import { Module } from '@nestjs/common';
import { GamePlayersService } from './game-players.service';
import { GamePlayersController } from './game-players.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GamePlayer } from './entities/game-player.entity';
import { Game } from '../games/entities/game.entity';
import { GamesModule } from '../games/games.module';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([GamePlayer, Game]),
    GamesModule,
    UsersModule,
  ],
  providers: [GamePlayersService],
  controllers: [GamePlayersController],
})
export class GamePlayersModule {}
