import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';
import { UserRole } from './enums/userRole';
import { SupabaseAuthGuard } from '../auth/supabase-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { UpdateUserProfileDto } from './dto/update-user-profile.dto';

@UseGuards(SupabaseAuthGuard, RolesGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly userService: UsersService) {}

  @Get()
  async getUsers(@Req() req: any): Promise<User[]> {
    return this.userService.getUsers(req.dbUser);
  }

  @Get('me')
  async getMe(@CurrentUser() supabaseUser: any) {
    const user = await this.userService.findBySupabaseId(supabaseUser.id);
    if (!user) {
      throw new NotFoundException('User not found in database');
    }
    return user;
  }

  @Get(':id')
  async getUserById(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: any,
  ): Promise<User> {
    return this.userService.getUserById(id, req.dbUser);
  }

  /**
   * Auth-sync endpoint: creates the local DB user from a verified Supabase token.
   * The role is always forced to USER regardless of any payload field.
   */
  @Post()
  async createUser(
    @Body('name') name: string,
    @Body('email') email: string,
  ): Promise<User> {
    return this.userService.createUser(name, email, UserRole.USER);
  }

  /**
   * Profile self-update: users may only update their own name.
   * Admins may update any user (handled by the service).
   */
  @Patch(':id')
  async updateUser(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserProfileDto,
    @Req() req: any,
  ): Promise<User> {
    const dbUser: User = req.dbUser;
    // Non-admins can only edit their own profile
    if (dbUser.role !== UserRole.ADMIN && dbUser.id !== id) {
      throw new ForbiddenException('You can only update your own profile');
    }
    return this.userService.updateUser(id, dto);
  }

  @Roles(UserRole.ADMIN)
  @Delete(':id')
  async deleteUser(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.userService.deleteUser(id);
  }
}
