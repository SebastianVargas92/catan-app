import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TournamentsService } from './tournaments.service';
import { TournamentsController } from './tournaments.controller';
import { Tournament } from './entities/tournament.entity';
import { User } from '../users/entities/user.entity';
import { GamePlayer } from '../game-players/entities/game-player.entity';
import { UsersModule } from '../users/users.module';
import { RolesGuard } from '../auth/roles.guard';

@Module({
  imports: [TypeOrmModule.forFeature([Tournament, User, GamePlayer]), UsersModule],
  providers: [TournamentsService, RolesGuard],
  controllers: [TournamentsController],
})
export class TournamentsModule {}
