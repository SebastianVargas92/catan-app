import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { UserRole } from './enums/userRole';

describe('UsersService', () => {
  let service: UsersService;

  const mockUserRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    save: jest.fn(),
    create: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should limit non-admin users to their own profile', async () => {
    const regularUser = { id: 'user-1', role: UserRole.USER } as User;

    await expect(service.getUserById('user-2', regularUser)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('should return only the requesting user for non-admin listings', async () => {
    const regularUser = { id: 'user-1', role: UserRole.USER } as User;
    mockUserRepository.find.mockResolvedValue([{ id: 'user-1' }]);

    const result = await service.getUsers(regularUser);

    expect(result).toEqual([{ id: 'user-1' }]);
  });
});
