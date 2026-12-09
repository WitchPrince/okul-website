export interface User {
  _id: string;
  name: string;
  email: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput extends LoginInput {
  name: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}
