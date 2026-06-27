import { Injectable, NotFoundException } from '@nestjs/common';
import { UpdateGamePlayerDto } from './dto/update-game-player-dto';
import { GamePlayer } from './entities/game-player.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GamesService } from '../games/games.service';
import { Game } from '../games/entities/game.entity';

@Injectable()
export class GamePlayersService {

  constructor(
    @InjectRepository(GamePlayer)
    private readonly gamePlayerRepository: Repository<GamePlayer>,

    @InjectRepository(Game)
    private readonly gameRepository: Repository<Game>,

    private readonly gameService: GamesService,
  ) {}

  async updateGamePlayer(
    gamePlayerId: string,
    dto: UpdateGamePlayerDto,
  ): Promise<Game> {

    const gamePlayer = await this.gamePlayerRepository.findOne({
      where: { id: gamePlayerId },
      relations: {
        game: true,
        user: true,
      },
    });

    if (!gamePlayer) {
      throw new NotFoundException('GamePlayer not found');
    }

    // recalcular total
    const totalPoints =
      dto.expansionPoints +
      dto.victoryCardPoints +
      (dto.roadsWin ? 2 : 0) +
      (dto.knightsWin ? 2 : 0);

    // actualizar datos
    gamePlayer.totalPoints = totalPoints;
    gamePlayer.roadsWin = dto.roadsWin;
    gamePlayer.knightsWin = dto.knightsWin;
    gamePlayer.victoryCardPoints = dto.victoryCardPoints;
    gamePlayer.expansionPoints = dto.expansionPoints;

    // We do all updates and rankings within a safe Transaction block
    const gameId = gamePlayer.game.id;
    await this.gamePlayerRepository.manager.transaction(async (manager) => {
      await manager.save(GamePlayer, gamePlayer);

      // recalculate game rankings
      const players = await manager.find(GamePlayer, {
        where: { game: { id: gameId } },
        relations: {
          user: true,
          game: true,
        },
      });

      players.sort((a, b) => b.totalPoints - a.totalPoints);

      for (let i = 0; i < players.length; i++) {
        players[i].finalRank = i + 1;
      }

      await manager.save(GamePlayer, players);

      // update winnerId
      const game = players[0].game;
      game.winnerId = players[0].user.id;

      await manager.save(Game, game);
    });

    return this.gameService.getGameById(gameId);
  }
}