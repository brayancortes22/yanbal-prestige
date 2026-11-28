import { useContext } from 'react';
import { BackgroundTasksContext } from '../context/backgroundTasksStore';

export const useBackgroundTasks = () => {
  const ctx = useContext(BackgroundTasksContext);
  if (!ctx) {
    throw new Error('useBackgroundTasks debe usarse dentro de BackgroundTasksProvider');
  }
  return ctx;
};
