export type AuthenticatedUser = {
  id: number;
  nome: string;
  email: string;
  role: "ADMIN" | "MOTORISTA";
};

export type JwtPayload = {
  sub: number;
  nome: string;
  email: string;
  role: "ADMIN" | "MOTORISTA";
  iat: number;
  exp: number;
};
