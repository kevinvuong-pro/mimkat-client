interface User {
  id: string;
  avatar?: string;
  createdAt: string;
  fullName?: string;
  username?: string;
}

interface UserRole {
  name: string;
  description: null | string;
}

interface CurrentUser extends User {
  email: string;
  isActive: boolean;
  roles: UserRole[];
  updatedAt: string;
  hasPassword: boolean;
  phoneNumber?: string;
  permissions: string[];
  hasGoogleAuth: boolean;
  isEmailVerified: boolean;
}

interface CurrentUserContextType {
  currentUser: null | CurrentUser;
}

export type { User, UserRole, CurrentUser, CurrentUserContextType };
