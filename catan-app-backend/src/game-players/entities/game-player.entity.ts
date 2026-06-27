import {
  Column,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Game } from '../../games/entities/game.entity';
import { User } from '../../users/entities/user.entity';

@Entity('game_players')
export class GamePlayer {

  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @ManyToOne(() => Game, (game) => game.players, {
    onDelete: 'CASCADE',
  })
  game!: Game;

  @Index()
  @ManyToOne(() => User, {
    eager: true,
  })
  user!: User;

  @Column({ type: 'int' })
  totalPoints!: number;

  @Column({ type: 'int' })
  finalRank!: number;

  @Column({ default: false })
  roadsWin!: boolean;

  @Column({ default: false })
  knightsWin!: boolean;

  @Column({ type: 'int', default: 0 })
  victoryCardPoints!: number;

  @Column({ type: 'int' })
  expansionPoints!: number;
}