import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  ManyToMany,
  JoinTable,
  OneToMany,
} from 'typeorm';
import { TournamentStatus } from '../enums/tournament-status.enum';
import { User } from '../../users/entities/user.entity';
import { Game } from '../../games/entities/game.entity';

@Entity('tournaments')
export class Tournament {

  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 100 })
  name!: string;

  @ManyToMany(() => User, (user) => user.tournaments)
  @JoinTable({
    name: 'tournament_users',
  })
  users!: User[];

  @OneToMany(() => Game, (game) => game.tournament)
  games!: Game[];

  @Column({
    type: 'enum',
    enum: TournamentStatus,
    default: TournamentStatus.ACTIVE,
  })
  status!: TournamentStatus;

  @CreateDateColumn()
  createdAt!: Date;
}