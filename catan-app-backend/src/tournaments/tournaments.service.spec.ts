import { Test, TestingModule } from '@nestjs/testing';
import { TournamentsService } from './tournaments.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Tournament } from './entities/tournament.entity';
import { GamePlayer } from '../game-players/entities/game-player.entity';
import { User } from '../users/entities/user.entity';

describe('TournamentsService', () => {
  let service: TournamentsService;

  const mockRepo = { find: jest.fn(), findOne: jest.fn(), save: jest.fn(), create: jest.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TournamentsService,
        { provide: getRepositoryToken(Tournament), useValue: mockRepo },
        { provide: getRepositoryToken(GamePlayer), useValue: mockRepo },
        { provide: getRepositoryToken(User), useValue: mockRepo },
      ],
    }).compile();

    service = module.get<TournamentsService>(TournamentsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
