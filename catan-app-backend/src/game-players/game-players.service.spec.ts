import { Test, TestingModule } from '@nestjs/testing';
import { GamePlayersService } from './game-players.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { GamePlayer } from './entities/game-player.entity';
import { Game } from '../games/entities/game.entity';
import { GamesService } from '../games/games.service';

describe('GamePlayersService', () => {
  let service: GamePlayersService;

  const mockRepo = { find: jest.fn(), findOne: jest.fn(), save: jest.fn(), create: jest.fn() };
  const mockGamesService = { update: jest.fn(), getGameById: jest.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GamePlayersService,
        { provide: getRepositoryToken(GamePlayer), useValue: mockRepo },
        { provide: getRepositoryToken(Game), useValue: mockRepo },
        { provide: GamesService, useValue: mockGamesService },
      ],
    }).compile();

    service = module.get<GamePlayersService>(GamePlayersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
