import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useDispatch } from 'react-redux';
import { supabase } from '../lib/supabase';
import { workoutApi } from '../store/workoutApi';
import { trackWorkoutStarted } from '../analytics';
import type { Exercise } from '../types';

function formatDuration(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function ActiveWorkoutScreen() {
  const dispatch = useDispatch();
  const [isActive, setIsActive] = useState(false);
  const [duration, setDuration] = useState(0);
  const [workoutId, setWorkoutId] = useState<string | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [saving, setSaving] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [newExercise, setNewExercise] = useState({
    name: '',
    sets: '',
    reps: '',
    weight: '',
  });

  useEffect(() => {
    if (isActive) {
      timerRef.current = setInterval(() => {
        setDuration((prev) => prev + 1);
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive]);

  const startWorkout = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error } = await supabase
      .from('workout_sessions')
      .insert({
        user_id: user.id,
        started_at: new Date().toISOString(),
        duration_seconds: 0,
        exercises: [],
      })
      .select('id')
      .single();

    if (error) {
      Alert.alert('Error', 'Failed to start workout');
      return;
    }

    setWorkoutId(data.id);
    setIsActive(true);
    setDuration(0);
    trackWorkoutStarted(data.id);
  };

  const stopWorkout = async () => {
    if (!workoutId) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('workout_sessions')
        .update({
          ended_at: new Date().toISOString(),
          duration_seconds: duration,
          exercises,
        })
        .eq('id', workoutId);

      if (error) {
        Alert.alert('Error', 'Failed to save workout');
        return;
      }

      dispatch(workoutApi.util.invalidateTags(['WorkoutHistory']));

      setIsActive(false);
      setWorkoutId(null);
      setDuration(0);
      setExercises([]);
      setNewExercise({ name: '', sets: '', reps: '', weight: '' });
    } finally {
      setSaving(false);
    }
  };

  const addExercise = () => {
    const name = newExercise.name.trim();
    const sets = parseInt(newExercise.sets, 10) || 0;
    const reps = parseInt(newExercise.reps, 10) || 0;
    const weight = parseFloat(newExercise.weight) || 0;

    if (!name) {
      Alert.alert('Error', 'Please enter exercise name');
      return;
    }

    setExercises((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        name,
        sets,
        reps,
        weight,
      },
    ]);
    setNewExercise({ name: '', sets: '', reps: '', weight: '' });
  };

  const removeExercise = (id: string) => {
    setExercises((prev) => prev.filter((e) => e.id !== id));
  };

  return (
    <View style={styles.container}>
      <View style={styles.timerSection}>
        <Text style={styles.timerLabel}>Workout Duration</Text>
        <Text style={styles.timer}>{formatDuration(duration)}</Text>
      </View>

      {!isActive ? (
        <TouchableOpacity style={styles.primaryButton} onPress={startWorkout}>
          <Text style={styles.primaryButtonText}>Start Workout</Text>
        </TouchableOpacity>
      ) : (
        <>
          <ScrollView style={styles.exercisesSection} keyboardShouldPersistTaps="handled">
            <Text style={styles.sectionTitle}>Exercises</Text>

            {exercises.map((ex) => (
              <View key={ex.id} style={styles.exerciseCard}>
                <View style={styles.exerciseInfo}>
                  <Text style={styles.exerciseName}>{ex.name}</Text>
                  <Text style={styles.exerciseDetail}>
                    {ex.sets} sets × {ex.reps} reps @ {ex.weight} kg
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={() => removeExercise(ex.id)}
                >
                  <Text style={styles.removeButtonText}>Remove</Text>
                </TouchableOpacity>
              </View>
            ))}

            <Text style={styles.addTitle}>Add Exercise</Text>
            <View style={styles.addForm}>
              <TextInput
                style={styles.input}
                placeholder="Exercise name"
                placeholderTextColor="#64748b"
                value={newExercise.name}
                onChangeText={(t) => setNewExercise((p) => ({ ...p, name: t }))}
              />
              <View style={styles.row}>
                <TextInput
                  style={[styles.input, styles.inputSmall]}
                  placeholder="Sets"
                  placeholderTextColor="#64748b"
                  value={newExercise.sets}
                  onChangeText={(t) => setNewExercise((p) => ({ ...p, sets: t }))}
                  keyboardType="number-pad"
                />
                <TextInput
                  style={[styles.input, styles.inputSmall]}
                  placeholder="Reps"
                  placeholderTextColor="#64748b"
                  value={newExercise.reps}
                  onChangeText={(t) => setNewExercise((p) => ({ ...p, reps: t }))}
                  keyboardType="number-pad"
                />
                <TextInput
                  style={[styles.input, styles.inputSmall]}
                  placeholder="Weight (kg)"
                  placeholderTextColor="#64748b"
                  value={newExercise.weight}
                  onChangeText={(t) => setNewExercise((p) => ({ ...p, weight: t }))}
                  keyboardType="decimal-pad"
                />
              </View>
              <TouchableOpacity style={styles.addButton} onPress={addExercise}>
                <Text style={styles.addButtonText}>Add Exercise</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>

          <TouchableOpacity
            style={[styles.stopButton, saving && styles.buttonDisabled]}
            onPress={stopWorkout}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.stopButtonText}>Stop & Save Workout</Text>
            )}
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
    padding: 24,
  },
  timerSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  timerLabel: {
    fontSize: 14,
    color: '#94a3b8',
    marginBottom: 8,
  },
  timer: {
    fontSize: 48,
    fontWeight: '700',
    color: '#22c55e',
    fontVariant: ['tabular-nums'],
  },
  primaryButton: {
    backgroundColor: '#22c55e',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  exercisesSection: {
    flex: 1,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#f8fafc',
    marginBottom: 16,
  },
  exerciseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#f8fafc',
  },
  exerciseDetail: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 4,
  },
  removeButton: {
    padding: 8,
  },
  removeButtonText: {
    color: '#ef4444',
    fontSize: 14,
  },
  addTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#f8fafc',
    marginTop: 24,
    marginBottom: 12,
  },
  addForm: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
  },
  input: {
    backgroundColor: '#0f172a',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#f8fafc',
    marginBottom: 12,
  },
  inputSmall: {
    flex: 1,
    marginHorizontal: 4,
    marginBottom: 0,
  },
  row: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  addButton: {
    backgroundColor: '#334155',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  addButtonText: {
    color: '#f8fafc',
    fontSize: 16,
  },
  stopButton: {
    backgroundColor: '#ef4444',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  stopButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
});
