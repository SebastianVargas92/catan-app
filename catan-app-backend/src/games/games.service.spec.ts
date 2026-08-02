import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { GamesService } from './games.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Game } from './entities/game.entity';
import { Tournament } from '../tournaments/entities/tournament.entity';
import { User } from '../users/entities/user.entity';
import { UserRole } from '../users/enums/userRole';
import { GameType } from './enums/game-type.enum';

describe('GamesService', () => {
  let service: GamesService;

  const mockRepo = {
    find: jest.fn(),
    findOne: jest.fn(),
    save: jest.fn(),
    create: jest.fn(),
  };
  const mockDataSource = {
    transaction: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GamesService,
        { provide: getRepositoryToken(Game), useValue: mockRepo },
        { provide: getRepositoryToken(Tournament), useValue: mockRepo },
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<GamesService>(GamesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should reject non-admin users creating games outside their tournaments', async () => {
    const regularUser = { id: 'user-1', role: UserRole.USER } as User;

    const manager = {
      findOne: jest.fn().mockResolvedValue({
        id: 'tournament-1',
        status: 'ACTIVE',
        users: [{ id: 'user-2' }],
      }),
      find: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
    };

    (mockDataSource.transaction as jest.Mock).mockImplementation((cb: any) =>
      cb(manager),
    );

    await expect(
      service.create(
        {
          type: GameType.NORMAL,
          players: [
            {
              userId: 'user-3',
              expansionPoints: 0,
              victoryCardPoints: 0,
              roadsWin: false,
              knightsWin: false,
            },
            {
              userId: 'user-3',
              expansionPoints: 0,
              victoryCardPoints: 0,
              roadsWin: false,
              knightsWin: false,
            },
            {
              userId: 'user-3',
              expansionPoints: 0,
              victoryCardPoints: 0,
              roadsWin: false,
              knightsWin: false,
            },
          ],
          tournamentId: 'tournament-1',
        } as any,
        regularUser,
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('should reject creating games in closed tournaments', async () => {
    const regularUser = { id: 'user-1', role: UserRole.USER } as User;

    const manager = {
      findOne: jest.fn().mockResolvedValue({
        id: 'tournament-1',
        status: 'CLOSED',
        users: [{ id: 'user-1' }],
      }),
      find: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
    };

    (mockDataSource.transaction as jest.Mock).mockImplementation((cb: any) =>
      cb(manager),
    );

    await expect(
      service.create(
        {
          type: GameType.NORMAL,
          players: [
            {
              userId: 'user-1',
              expansionPoints: 0,
              victoryCardPoints: 0,
              roadsWin: false,
              knightsWin: false,
            },
            {
              userId: 'user-1',
              expansionPoints: 0,
              victoryCardPoints: 0,
              roadsWin: false,
              knightsWin: false,
            },
            {
              userId: 'user-1',
              expansionPoints: 0,
              victoryCardPoints: 0,
              roadsWin: false,
              knightsWin: false,
            },
          ],
          tournamentId: 'tournament-1',
        } as any,
        regularUser,
      ),
    ).rejects.toThrow('Cannot create games in a closed tournament');
  });
});
