import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useDispatch } from 'react-redux';
import { workoutApi } from '../store/workoutApi';
import { useGetWorkoutHistoryQuery } from '../store/workoutApi';
import type { WorkoutSessionRow } from '../types';

// Accumulate workouts from all fetched pages for infinite scroll
function useAccumulatedWorkouts(page: number) {
  const { data, ...rest } = useGetWorkoutHistoryQuery({ page });
  const [accumulated, setAccumulated] = useState<WorkoutSessionRow[]>([]);

  useEffect(() => {
    if (data) {
      setAccumulated((prev) =>
        page === 0 ? data.workouts : [...prev, ...data.workouts]
      );
    }
  }, [data, page]);

  return { ...rest, workouts: accumulated, hasMore: data?.hasMore ?? false };
}

function formatDate(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs}s`;
}

function WorkoutCard({ workout }: { workout: WorkoutSessionRow }) {
  const exercises = (workout.exercises || []) as Array<{ name: string; sets: number; reps: number; weight: number }>;
  const exerciseCount = exercises.length;

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardDate}>{formatDate(workout.started_at)}</Text>
        <Text style={styles.cardDuration}>{formatDuration(workout.duration_seconds)}</Text>
      </View>
      <Text style={styles.cardExercises}>
        {exerciseCount} exercise{exerciseCount !== 1 ? 's' : ''}
      </Text>
      {exercises.length > 0 && (
        <View style={styles.exerciseList}>
          {exercises.slice(0, 3).map((ex, i) => (
            <Text key={i} style={styles.exerciseItem}>
              • {ex.name}: {ex.sets}×{ex.reps} @ {ex.weight}kg
            </Text>
          ))}
          {exercises.length > 3 && (
            <Text style={styles.exerciseItem}>+{exercises.length - 3} more</Text>
          )}
        </View>
      )}
    </View>
  );
}

export function WorkoutHistoryScreen() {
  const [page, setPage] = useState(0);
  const { workouts, hasMore, isLoading, isFetching, refetch } =
    useAccumulatedWorkouts(page);

  const isRefreshing = isLoading && page === 0;

  const loadMore = () => {
    if (hasMore && !isFetching) {
      setPage((p) => p + 1);
    }
  };

  const dispatch = useDispatch();

  const handleRefresh = () => {
    setPage(0);
    dispatch(workoutApi.util.invalidateTags(['WorkoutHistory']));
  };

  const renderItem = ({ item }: { item: WorkoutSessionRow }) => (
    <WorkoutCard workout={item} />
  );

  const renderFooter = () => {
    if (!hasMore || workouts.length === 0) return null;
    return (
      <View style={styles.footer}>
        {isFetching ? (
          <ActivityIndicator color="#22c55e" />
        ) : (
          <TouchableOpacity onPress={loadMore} style={styles.loadMoreButton}>
            <Text style={styles.loadMoreText}>Load More</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const renderEmpty = () => (
    <View style={styles.empty}>
      <Text style={styles.emptyText}>No workouts yet</Text>
      <Text style={styles.emptySubtext}>Start a workout to see your history here</Text>
    </View>
  );

  if (isRefreshing) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#22c55e" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Workout History</Text>
      <FlatList
        data={workouts}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isFetching && page === 0 && !isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#22c55e"
          />
        }
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={renderFooter}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
    padding: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#f8fafc',
    marginBottom: 20,
  },
  listContent: {
    paddingBottom: 24,
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardDate: {
    fontSize: 16,
    fontWeight: '600',
    color: '#f8fafc',
  },
  cardDuration: {
    fontSize: 14,
    color: '#22c55e',
    fontWeight: '600',
  },
  cardExercises: {
    fontSize: 14,
    color: '#94a3b8',
    marginBottom: 8,
  },
  exerciseList: {
    marginTop: 4,
  },
  exerciseItem: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 2,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyText: {
    fontSize: 18,
    color: '#94a3b8',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#64748b',
  },
  footer: {
    padding: 24,
    alignItems: 'center',
  },
  loadMoreButton: {
    padding: 12,
  },
  loadMoreText: {
    color: '#22c55e',
    fontSize: 16,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0f172a',
  },
});
