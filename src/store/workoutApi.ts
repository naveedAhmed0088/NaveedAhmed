import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { supabase } from '../lib/supabase';
import type { WorkoutSessionRow } from '../types';

const PAGE_SIZE = 10;

export const workoutApi = createApi({
  reducerPath: 'workoutApi',
  baseQuery: fetchBaseQuery({
    baseUrl: '',
    prepareHeaders: async () => {
      const { data: { session } } = await supabase.auth.getSession();
      return {
        Authorization: session?.access_token ? `Bearer ${session.access_token}` : '',
      };
    },
  }),
  tagTypes: ['WorkoutHistory'],
  endpoints: (builder) => ({
    getWorkoutHistory: builder.query<
      { workouts: WorkoutSessionRow[]; hasMore: boolean },
      { page: number }
    >({
      queryFn: async ({ page }) => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          return { error: { status: 401, data: 'Unauthorized' } };
        }

        const from = page * PAGE_SIZE;
        const to = from + PAGE_SIZE - 1;

        const { data, error } = await supabase
          .from('workout_sessions')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .range(from, to);

        if (error) {
          return { error: { status: 500, data: error.message } };
        }

        const workouts = (data || []) as WorkoutSessionRow[];
        const hasMore = workouts.length === PAGE_SIZE;

        return { data: { workouts, hasMore } };
      },
      providesTags: (result, error, { page }) =>
        result
          ? [
              ...result.workouts.map(({ id }) => ({ type: 'WorkoutHistory' as const, id })),
              { type: 'WorkoutHistory', id: `PAGE_${page}` },
            ]
          : [{ type: 'WorkoutHistory', id: `PAGE_${page}` }],
    }),
  }),
});

export const { useGetWorkoutHistoryQuery } = workoutApi;
