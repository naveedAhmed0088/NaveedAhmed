type AnalyticsEvent = 'workout_started';

export const trackEvent = (event: AnalyticsEvent, params?: Record<string, unknown>) => {
  // In production, integrate with your analytics provider (Firebase Analytics, Mixpanel, etc.)
  if (__DEV__) {
    console.log('[Analytics]', event, params);
  }
};

export const trackWorkoutStarted = (workoutId: string) => {
  trackEvent('workout_started', { workout_id: workoutId });
};
