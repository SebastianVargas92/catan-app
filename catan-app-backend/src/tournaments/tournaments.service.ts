import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { TournamentStatus } from './enums/tournament-status.enum';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Tournament } from './entities/tournament.entity';
import { User } from '../users/entities/user.entity';
import { CreateTournamentDto } from './dto/create-tournament.dto';
import { GamePlayer } from '../game-players/entities/game-player.entity';
import { UserRole } from '../users/enums/userRole';

@Injectable()
export class TournamentsService {
  constructor(
    @InjectRepository(Tournament)
    private readonly tournamentRepository: Repository<Tournament>,

    @InjectRepository(GamePlayer)
    private readonly gamePlayerRepository: Repository<GamePlayer>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async create(
    dto: CreateTournamentDto,
    requestingUser?: User,
  ): Promise<Tournament> {
    if (requestingUser && requestingUser.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only admins can create tournaments');
    }

    const { name, userIds } = dto;

    const users = await this.userRepository.find({
      where: { id: In(userIds) },
    });

    if (users.length !== userIds.length) {
      throw new BadRequestException('One or more users not found');
    }

    const tournament = this.tournamentRepository.create({
      name,
      users,
    });

    const saved = await this.tournamentRepository.save(tournament);

    const tournamentWithUsers = await this.tournamentRepository.findOne({
      where: { id: saved.id },
      relations: ['users'],
    });

    if (!tournamentWithUsers) {
      throw new NotFoundException('Tournament not found after creation');
    }

    return tournamentWithUsers;
  }

  async getRanking(tournamentId: string, requestingUser: User) {
    // Non-admins can only see the ranking of tournaments they participate in
    if (requestingUser.role !== UserRole.ADMIN) {
      const isMember = await this.tournamentRepository
        .createQueryBuilder('t')
        .innerJoin('t.users', 'u')
        .where('t.id = :tournamentId', { tournamentId })
        .andWhere('u.id = :userId', { userId: requestingUser.id })
        .getCount();
      if (!isMember) {
        throw new ForbiddenException(
          'You are not a participant of this tournament',
        );
      }
    }

    const ranking = await this.gamePlayerRepository
      .createQueryBuilder('gp')
      .innerJoin('gp.user', 'user')
      .innerJoin('gp.game', 'game')
      .where('game.tournamentId = :tournamentId', { tournamentId })
      .select('user.id', 'userId')
      .addSelect('user.name', 'name')
      .addSelect('COUNT(gp.id)', 'gamesPlayed')
      .addSelect('SUM(CASE WHEN gp.finalRank = 1 THEN 1 ELSE 0 END)', 'wins')
      .addSelect('COALESCE(SUM(gp.totalPoints),0)', 'totalPoints')
      .addSelect('COALESCE(AVG(gp.totalPoints),0)', 'avgPoints')
      .groupBy('user.id')
      .addGroupBy('user.name')
      .orderBy('"totalPoints"', 'DESC')
      .addOrderBy('wins', 'DESC')
      .addOrderBy('"avgPoints"', 'DESC')
      .getRawMany();

    return ranking.map((r) => ({
      userId: r.userId,
      name: r.name,
      gamesPlayed: Number(r.gamesPlayed),
      wins: Number(r.wins),
      totalPoints: Number(r.totalPoints),
      avgPoints: Number(r.avgPoints),
    }));
  }

  async getTournaments(requestingUser: User): Promise<Tournament[]> {
    if (requestingUser.role === UserRole.ADMIN) {
      return this.tournamentRepository.find({
        relations: ['users'],
        order: { createdAt: 'DESC' },
      });
    }

    // Regular users only see tournaments they are registered in
    return this.tournamentRepository
      .createQueryBuilder('t')
      .innerJoinAndSelect('t.users', 'allUsers')
      .innerJoin('t.users', 'filterUser')
      .where('filterUser.id = :userId', { userId: requestingUser.id })
      .orderBy('t.createdAt', 'DESC')
      .getMany();
  }

  async finish(id: string, requestingUser?: User): Promise<Tournament> {
    if (requestingUser && requestingUser.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only admins can finish tournaments');
    }

    const tournament = await this.tournamentRepository.findOne({
      where: { id },
      relations: ['users'],
    });

    if (!tournament) {
      throw new NotFoundException('Tournament not found');
    }

    tournament.status = TournamentStatus.CLOSED;
    return this.tournamentRepository.save(tournament);
  }

  async reopen(id: string, requestingUser?: User): Promise<Tournament> {
    if (requestingUser && requestingUser.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only admins can reopen tournaments');
    }

    const tournament = await this.tournamentRepository.findOne({
      where: { id },
      relations: ['users'],
    });

    if (!tournament) {
      throw new NotFoundException('Tournament not found');
    }

    tournament.status = TournamentStatus.ACTIVE;
    return this.tournamentRepository.save(tournament);
  }
}
