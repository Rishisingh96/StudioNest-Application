import { UserRoleType } from '../../constants/roles';

export interface RegisterDTO {
  name: string;
  email: string;
  password: string;
}

export interface LoginDTO {
  email: string;
  password: string;
}

export interface AuthResponseDTO {
  _id: string;
  name: string;
  email: string;
  role: UserRoleType;
  token: string;
}
