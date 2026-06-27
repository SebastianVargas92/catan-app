import { Test, TestingModule } from '@nestjs/testing';
import { GamePlayersController } from './game-players.controller';
import { GamePlayersService } from './game-players.service';
import { SupabaseAuthGuard } from '../auth/supabase-auth.guard';
import { RolesGuard } from '../auth/roles.guard';

describe('GamePlayersController', () => {
  let controller: GamePlayersController;

  const mockGamePlayersService = { updateGamePlayer: jest.fn() };
  const mockGuard = { canActivate: jest.fn(() => true) };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [GamePlayersController],
      providers: [{ provide: GamePlayersService, useValue: mockGamePlayersService }],
    })
      .overrideGuard(SupabaseAuthGuard).useValue(mockGuard)
      .overrideGuard(RolesGuard).useValue(mockGuard)
      .compile();

    controller = module.get<GamePlayersController>(GamePlayersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
