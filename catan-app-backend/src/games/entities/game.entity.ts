import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  OneToMany,
  ManyToOne,
  Index,
  JoinColumn,
} from 'typeorm';
import { GameType } from '../enums/game-type.enum';
import { GamePlayer } from '../../game-players/entities/game-player.entity';
import { Tournament } from '../../tournaments/entities/tournament.entity';

@Entity('games')
export class Game {

  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({
    type: 'enum',
    enum: GameType,
  })
  type!: GameType;

  @Column({ type: 'uuid', nullable: true })
  winnerId?: string;

  @Column({ type: 'varchar', nullable: true })
  photoUrl?: string;

  @OneToMany(() => GamePlayer, (gamePlayer) => gamePlayer.game, {
    cascade: true,
  })
  players!: GamePlayer[];

  @Index()
  @Column({ type: 'uuid' })
  tournamentId!: string;

  @ManyToOne(() => Tournament, (tournament) => tournament.games, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'tournamentId' })
  tournament!: Tournament;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}