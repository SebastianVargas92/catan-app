import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { GamesService } from './games.service';
import { CreateGameDto } from './dto/create-game.dto';
import { UpdateGameDto } from './dto/update-game.dto';
import { SupabaseAuthGuard } from '../auth/supabase-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UserRole } from '../users/enums/userRole';

@UseGuards(SupabaseAuthGuard, RolesGuard)
@Controller('games')
export class GamesController {
  constructor(private readonly gamesService: GamesService) {}

  @Roles(UserRole.ADMIN)
  @Post()
  create(@Body() createGameDto: CreateGameDto, @Req() req: any) {
    return this.gamesService.create(createGameDto, req.dbUser);
  }

  @Roles(UserRole.ADMIN)
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateGameDto: UpdateGameDto,
    @Req() req: any,
  ) {
    return this.gamesService.update(id, updateGameDto, req.dbUser);
  }

  @Get()
  getAll(@Query('page') page = 1, @Query('limit') limit = 10, @Req() req: any) {
    return this.gamesService.getGames(+page, +limit, req.dbUser);
  }

  @Get(':id')
  getById(@Param('id', ParseUUIDPipe) id: string, @Req() req: any) {
    return this.gamesService.getGameById(id, req.dbUser);
  }

  @Get('tournament/:tournamentId')
  getByTournament(
    @Param('tournamentId', ParseUUIDPipe) tournamentId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 10,
    @Req() req: any,
  ) {
    return this.gamesService.getGamesByTournament(
      tournamentId,
      +page,
      +limit,
      req.dbUser,
    );
  }
}
