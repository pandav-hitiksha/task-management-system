import type { TeamRole } from '../../constants/enums';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  teamRole?: TeamRole;
  avatarUrl: string | null;
  createdAt: string;
}

export interface AuthSessionData {
  user: AuthUser;
  accessToken: string;
}
