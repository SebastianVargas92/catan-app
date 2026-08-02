import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { Repository } from 'typeorm';
import { UserRole } from './enums/userRole';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async getUsers(requestingUser?: User): Promise<User[]> {
    if (requestingUser && requestingUser.role !== UserRole.ADMIN) {
      return this.usersRepository.find({
        where: { id: requestingUser.id },
        relations: ['tournaments'],
      });
    }

    return this.usersRepository.find({
      relations: ['tournaments'],
    });
  }

  async getUserById(id: string, requestingUser?: User): Promise<User> {
    if (
      requestingUser &&
      requestingUser.role !== UserRole.ADMIN &&
      requestingUser.id !== id
    ) {
      throw new ForbiddenException('You can only view your own profile');
    }

    const user = await this.usersRepository.findOne({
      where: { id },
      relations: ['tournaments'],
    });
    if (!user) {
      throw new NotFoundException(`User with ID: ${id} not found.`);
    }
    return user;
  }

  async createUser(
    name: string,
    email: string,
    role: UserRole = UserRole.USER,
    supabaseId?: string,
  ): Promise<User> {
    const existing = await this.usersRepository.findOne({ where: { email } });
    if (existing) {
      throw new Error(`Email ${email} is already in use`);
    }
    const newUser = this.usersRepository.create({
      name,
      email,
      role,
      supabaseId,
    });
    return this.usersRepository.save(newUser);
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    const user = await this.getUserById(id);
    Object.assign(user, updates);
    return this.usersRepository.save(user);
  }

  async deleteUser(id: string): Promise<void> {
    const result = await this.usersRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
  }

  async getUserByEmail(email: string): Promise<User> {
    const user = await this.usersRepository.findOneBy({ email });
    if (!user) {
      throw new NotFoundException(`User with email: ${email} not found.`);
    }
    return user;
  }

  async findBySupabaseId(supabaseId: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { supabaseId } });
  }

  async findOptionalBySupabaseId(supabaseId: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { supabaseId },
      relations: ['tournaments'],
    });
  }

  async findOptionalByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: { email },
      relations: ['tournaments'],
    });
  }

  async linkSupabaseId(userId: string, supabaseId: string): Promise<User> {
    await this.usersRepository.update(userId, { supabaseId });
    return this.usersRepository.findOne({
      where: { id: userId },
      relations: ['tournaments'],
    }) as Promise<User>;
  }

  /**
   * Returns the tournaments a user is participating in.
   * Throws NotFoundException if the user does not exist.
   */
  async getTournamentsForUser(userId: string) {
    const user = await this.usersRepository.findOne({
      where: { id: userId },
      relations: ['tournaments'],
    });
    if (!user) {
      throw new NotFoundException(`User with ID: ${userId} not found.`);
    }
    return user.tournaments;
  }
}
