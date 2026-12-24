import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getApiErrorMessage, setAccessToken } from '../../lib/api';
import { useAuth } from '../auth/AuthContext';
import { boardsKeys } from '../boards/useBoards';
import { tasksKeys } from '../tasks/useTasks';
import {
  changePasswordApi,
  removeAvatarApi,
  setPresetAvatarApi,
  updateProfileApi,
  uploadAvatarApi,
} from './profile.api';
import type { UpdateProfileFormValues } from './profile.schema';

function useSyncUserCaches() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: boardsKeys.all });
    void queryClient.invalidateQueries({ queryKey: tasksKeys.all });
    void queryClient.invalidateQueries({ queryKey: ['reports', 'analytics'] });
    void queryClient.invalidateQueries({ queryKey: ['users', 'search'] });
    void queryClient.invalidateQueries({ queryKey: ['boards'] });
  };
}

export function useUpdateProfile() {
  const { setUser } = useAuth();
  const syncCaches = useSyncUserCaches();
  return useMutation({
    mutationFn: (input: UpdateProfileFormValues) => updateProfileApi(input),
    onSuccess: (user) => {
      setUser(user);
      syncCaches();
      toast.success('Profile updated');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

export function useUploadAvatar() {
  const { setUser } = useAuth();
  const syncCaches = useSyncUserCaches();
  return useMutation({
    mutationFn: (file: File) => uploadAvatarApi(file),
    onSuccess: (user) => {
      setUser(user);
      syncCaches();
      toast.success('Profile picture updated');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

export function useSetPresetAvatar() {
  const { setUser } = useAuth();
  const syncCaches = useSyncUserCaches();
  return useMutation({
    mutationFn: (avatarUrl: string) => setPresetAvatarApi(avatarUrl),
    onSuccess: (user) => {
      setUser(user);
      syncCaches();
      toast.success('Avatar updated');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

export function useRemoveAvatar() {
  const { setUser } = useAuth();
  const syncCaches = useSyncUserCaches();
  return useMutation({
    mutationFn: () => removeAvatarApi(),
    onSuccess: (user) => {
      setUser(user);
      syncCaches();
      toast.success('Profile picture removed');
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}

export function useChangePassword() {
  const { setUser } = useAuth();
  return useMutation({
    mutationFn: (input: { currentPassword: string; newPassword: string }) =>
      changePasswordApi(input),
    onSuccess: (data) => {
      setAccessToken(data.accessToken);
      setUser(data.user);
      toast.success(data.message);
    },
    onError: (err) => toast.error(getApiErrorMessage(err)),
  });
}
