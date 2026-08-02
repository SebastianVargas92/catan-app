import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Game } from './entities/game.entity';
import { GamePlayer } from '../game-players/entities/game-player.entity';
import { User } from '../users/entities/user.entity';
import { UserRole } from '../users/enums/userRole';
import { CreateGameDto } from './dto/create-game.dto';
import { UpdateGameDto } from './dto/update-game.dto';
import { Tournament } from '../tournaments/entities/tournament.entity';
import { TournamentStatus } from '../tournaments/enums/tournament-status.enum';

@Injectable()
export class GamesService {
  constructor(
    @InjectRepository(Game)
    private readonly gameRepository: Repository<Game>,

    @InjectRepository(Tournament)
    private readonly tournamentRepository: Repository<Tournament>,

    private readonly dataSource: DataSource,
  ) {}

  async create(
    createGameDto: CreateGameDto,
    requestingUser?: User,
  ): Promise<Game> {
    const { type, players, tournamentId } = createGameDto;

    if (players.length < 3) {
      throw new BadRequestException('A game must have at least 3 players');
    }

    return this.dataSource.transaction(async (manager) => {
      // 🔥 Validar torneo
      const tournament = await manager.findOne(Tournament, {
        where: { id: tournamentId },
        relations: ['users'],
      });

      if (!tournament) {
        throw new NotFoundException('Tournament not found');
      }

      if (tournament.status === TournamentStatus.CLOSED) {
        throw new BadRequestException(
          'Cannot create games in a closed tournament',
        );
      }

      if (requestingUser && requestingUser.role !== UserRole.ADMIN) {
        const isParticipant = tournament.users.some(
          (u) => u.id === requestingUser.id,
        );
        if (!isParticipant) {
          throw new ForbiddenException(
            'You can only create games in tournaments you participate in',
          );
        }
      }

      // 🔥 Validar que todos los players pertenezcan al torneo
      const tournamentUserIds = tournament.users.map((u) => u.id);

      const invalidPlayer = players.find(
        (p) => !tournamentUserIds.includes(p.userId),
      );

      if (invalidPlayer) {
        throw new BadRequestException(
          'All players must belong to the tournament',
        );
      }

      // 🔥 Buscar usuarios
      const userIds = players.map((p) => p.userId);

      const users = await manager.find(User, {
        where: userIds.map((id) => ({ id })),
      });

      if (users.length !== userIds.length) {
        throw new BadRequestException('One or more users not found');
      }

      // 🔥 Crear Game usando tournamentId (no objeto)
      const game = manager.create(Game, {
        type,
        tournamentId,
      });

      await manager.save(game);

      // 🔥 Ordenar por puntos totales
      const sortedPlayers = [...players].sort((a, b) => {
        const totalA =
          a.expansionPoints +
          a.victoryCardPoints +
          (a.roadsWin ? 2 : 0) +
          (a.knightsWin ? 2 : 0);
        const totalB =
          b.expansionPoints +
          b.victoryCardPoints +
          (b.roadsWin ? 2 : 0) +
          (b.knightsWin ? 2 : 0);
        return totalB - totalA;
      });

      const gamePlayers: GamePlayer[] = [];

      for (let i = 0; i < sortedPlayers.length; i++) {
        const playerDto = sortedPlayers[i];

        const totalPoints =
          playerDto.expansionPoints +
          playerDto.victoryCardPoints +
          (playerDto.roadsWin ? 2 : 0) +
          (playerDto.knightsWin ? 2 : 0);

        const user = users.find((u) => u.id === playerDto.userId);

        const gamePlayer = manager.create(GamePlayer, {
          game,
          user,
          totalPoints,
          finalRank: i + 1,
          roadsWin: playerDto.roadsWin,
          knightsWin: playerDto.knightsWin,
          victoryCardPoints: playerDto.victoryCardPoints,
          expansionPoints: playerDto.expansionPoints,
        });

        gamePlayers.push(gamePlayer);
      }

      await manager.save(gamePlayers);

      // 🔥 Guardar winnerId
      game.winnerId = gamePlayers.find((p) => p.finalRank === 1)?.user.id;

      await manager.save(game);

      return game;
    });
  }

  async getGames(page = 1, limit = 10, requestingUser?: User): Promise<Game[]> {
    const qb = this.gameRepository
      .createQueryBuilder('game')
      .leftJoinAndSelect('game.players', 'player')
      .leftJoinAndSelect('player.user', 'playerUser')
      .leftJoinAndSelect('game.tournament', 'tournament');

    if (requestingUser && requestingUser.role !== UserRole.ADMIN) {
      // Filter to games whose tournament includes this user
      qb.innerJoin('tournament.users', 'tUser').andWhere('tUser.id = :userId', {
        userId: requestingUser.id,
      });
    }

    return qb
      .orderBy('game.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();
  }

  async getGamesByTournament(
    tournamentId: string,
    page = 1,
    limit = 10,
    requestingUser?: User,
  ): Promise<Game[]> {
    // Non-admins must be a participant of this tournament
    if (requestingUser && requestingUser.role !== UserRole.ADMIN) {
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

    return this.gameRepository.find({
      where: { tournamentId },
      relations: {
        players: {
          user: true,
        },
        tournament: true,
      },
      order: {
        createdAt: 'DESC',
      },
      skip: (page - 1) * limit,
      take: limit,
    });
  }

  async getGameById(gameId: string, requestingUser?: User): Promise<Game> {
    const game = await this.gameRepository.findOne({
      where: { id: gameId },
      relations: {
        players: {
          user: true,
        },
        tournament: true,
      },
      order: {
        players: {
          finalRank: 'ASC',
        },
      },
    });

    if (!game) {
      throw new NotFoundException('Game not found');
    }

    // Non-admins can only view games within their tournaments
    if (requestingUser && requestingUser.role !== UserRole.ADMIN) {
      const isMember = await this.tournamentRepository
        .createQueryBuilder('t')
        .innerJoin('t.users', 'u')
        .where('t.id = :tournamentId', { tournamentId: game.tournamentId })
        .andWhere('u.id = :userId', { userId: requestingUser.id })
        .getCount();
      if (!isMember) {
        throw new ForbiddenException(
          "You are not a participant of this game's tournament",
        );
      }
    }

    return game;
  }

  async update(
    gameId: string,
    updateGameDto: UpdateGameDto,
    requestingUser?: User,
  ): Promise<Game> {
    const { type, players: playerFields } = updateGameDto;

    const game = await this.gameRepository.findOne({
      where: { id: gameId },
      relations: {
        players: {
          user: true,
        },
      },
    });

    if (!game) {
      throw new NotFoundException('Game not found');
    }

    if (requestingUser && requestingUser.role !== UserRole.ADMIN) {
      const tournament = await this.tournamentRepository.findOne({
        where: { id: game.tournamentId },
        relations: ['users'],
      });

      if (!tournament) {
        throw new NotFoundException('Tournament not found');
      }

      const isParticipant = tournament.users.some(
        (u) => u.id === requestingUser.id,
      );
      if (!isParticipant) {
        throw new ForbiddenException(
          'You can only update games in tournaments you participate in',
        );
      }
    }

    // Update basic fields
    game.type = type;

    // Update and compute player points
    for (const field of playerFields) {
      const gamePlayer = game.players.find((gp) => gp.id === field.id);
      if (!gamePlayer) {
        throw new BadRequestException(
          `Player with ID ${field.id} is not part of this game`,
        );
      }

      gamePlayer.expansionPoints = field.expansionPoints;
      gamePlayer.victoryCardPoints = field.victoryCardPoints;
      gamePlayer.roadsWin = field.roadsWin;
      gamePlayer.knightsWin = field.knightsWin;
      gamePlayer.totalPoints =
        field.expansionPoints +
        field.victoryCardPoints +
        (field.roadsWin ? 2 : 0) +
        (field.knightsWin ? 2 : 0);
    }

    // Sort players to re-rank
    const sortedPlayers = [...game.players].sort(
      (a, b) => b.totalPoints - a.totalPoints,
    );
    for (let i = 0; i < sortedPlayers.length; i++) {
      sortedPlayers[i].finalRank = i + 1;
    }

    // Set winner before saving
    const topPlayer = sortedPlayers[0];
    game.winnerId = topPlayer?.user?.id;

    // Save players and game atomicly inside a transaction
    await this.dataSource.transaction(async (manager) => {
      await manager.save(GamePlayer, game.players);
      await manager.save(Game, game);
    });

    game.players = sortedPlayers;
    return game;
  }
}
