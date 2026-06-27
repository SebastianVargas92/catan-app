import { Body, Controller, Param, ParseUUIDPipe, Patch, UseGuards } from '@nestjs/common';
import { UpdateGamePlayerDto } from './dto/update-game-player-dto';
import { GamePlayersService } from './game-players.service';
import { SupabaseAuthGuard } from '../auth/supabase-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UserRole } from '../users/enums/userRole';

@UseGuards(SupabaseAuthGuard, RolesGuard)
@Controller('game-players')
export class GamePlayersController {
  constructor(private readonly gamePlayerService : GamePlayersService) {}

@Roles(UserRole.ADMIN)
@Patch('player/:id')
updateGamePlayer(
  @Param('id', ParseUUIDPipe) id: string,
  @Body() dto: UpdateGamePlayerDto,
) {
  return this.gamePlayerService.updateGamePlayer(id, dto);
}


}
