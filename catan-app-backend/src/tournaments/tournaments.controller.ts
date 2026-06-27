import { Controller, Post, Body, Get, Param, Patch, UseGuards, Req } from '@nestjs/common';
import { CreateTournamentDto } from './dto/create-tournament.dto';
import { TournamentsService } from './tournaments.service';
import { SupabaseAuthGuard } from '../auth/supabase-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UserRole } from '../users/enums/userRole';

@UseGuards(SupabaseAuthGuard, RolesGuard)
@Controller('tournaments')
export class TournamentsController {
  constructor(private readonly tournamentsService: TournamentsService) {}

  @Roles(UserRole.ADMIN)
  @Post()
  create(@Body() dto: CreateTournamentDto) {
    return this.tournamentsService.create(dto);
  }

  @Get()
  getTournaments(@Req() req: any) {
    return this.tournamentsService.getTournaments(req.dbUser);
  }

  @Get(':id/ranking')
  getRanking(@Param('id') id: string, @Req() req: any) {
    return this.tournamentsService.getRanking(id, req.dbUser);
  }

  @Roles(UserRole.ADMIN)
  @Patch(':id/finish')
  finish(@Param('id') id: string) {
    return this.tournamentsService.finish(id);
  }
}
