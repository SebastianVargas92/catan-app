import { Module } from '@nestjs/common';
import { GamesService } from './games.service';
import { GamesController } from './games.controller';
import { Game } from './entities/game.entity';
import { GamePlayer } from '../game-players/entities/game-player.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Tournament } from '../tournaments/entities/tournament.entity';
import { User } from '../users/entities/user.entity';
import { UsersModule } from '../users/users.module';
import { RolesGuard } from '../auth/roles.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([Game, GamePlayer, Tournament, User]),
    UsersModule,
  ],
  providers: [GamesService, RolesGuard],
  controllers: [GamesController],
  exports: [GamesService],
})
export class GamesModule {}
 