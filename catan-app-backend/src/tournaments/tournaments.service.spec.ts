import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { TournamentsService } from './tournaments.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Tournament } from './entities/tournament.entity';
import { GamePlayer } from '../game-players/entities/game-player.entity';
import { User } from '../users/entities/user.entity';
import { UserRole } from '../users/enums/userRole';

describe('TournamentsService', () => {
  let service: TournamentsService;

  const mockRepo = {
    find: jest.fn(),
    findOne: jest.fn(),
    save: jest.fn(),
    create: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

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

  it('should reject non-admin users creating tournaments', async () => {
    const regularUser = { id: 'user-1', role: UserRole.USER } as User;

    await expect(
      service.create(
        { name: 'New tournament', userIds: ['user-1'] } as any,
        regularUser,
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('should reject non-admin users finishing tournaments', async () => {
    const regularUser = { id: 'user-1', role: UserRole.USER } as User;

    await expect(service.finish('tournament-1', regularUser)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('should reject non-admin users reopening tournaments', async () => {
    const regularUser = { id: 'user-1', role: UserRole.USER } as User;

    await expect(service.reopen('tournament-1', regularUser)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('should reject non-admin users from viewing rankings for tournaments they do not participate in', async () => {
    const regularUser = { id: 'user-1', role: UserRole.USER } as User;

    const queryBuilder = {
      innerJoin: jest.fn().mockReturnThis(),
      innerJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getCount: jest.fn().mockResolvedValue(0),
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      addGroupBy: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn().mockResolvedValue([]),
    };

    mockRepo.createQueryBuilder.mockReturnValue(queryBuilder as any);

    await expect(
      service.getRanking('tournament-1', regularUser),
    ).rejects.toThrow(ForbiddenException);
  });
});
