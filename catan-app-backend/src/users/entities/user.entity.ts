import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn, ManyToMany, OneToMany, Index } from "typeorm";
import { UserRole } from "../enums/userRole";
import { Tournament } from '../../tournaments/entities/tournament.entity';
import { GamePlayer } from "../../game-players/entities/game-player.entity";

@Entity('users')
export class User {

  @Column({ type: 'varchar', unique: true, nullable: true })
  supabaseId?: string;

  @PrimaryGeneratedColumn('uuid') 
  id!: string;

  @Column({ type: 'varchar', length: 100 })
  name!: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 100 })
  email!: string;

  @Column({ type: 'enum', enum: UserRole, default: UserRole.USER})
  role!: UserRole;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  // tournaments this user participates in
  @ManyToMany(() => Tournament, (tournament) => tournament.users)
  tournaments!: Tournament[];

  @OneToMany(() => GamePlayer, (gp) => gp.user)
  gamePlayers!: GamePlayer[];



}