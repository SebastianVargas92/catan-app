import type { User } from "../users/types"

export type Tournament = {
  id: string
  name: string
  status: 'ACTIVE' | 'CLOSED'
  createdAt: string
  users?: User[];
  usersCount?: number;
}