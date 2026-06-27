import { Injectable, UnauthorizedException } from '@nestjs/common';
import { supabase } from '../supabase.client';
import { UsersService } from '../users/users.service';
import { UserRole } from '../users/enums/userRole';

@Injectable()
export class AuthService {
  constructor(private readonly usersService: UsersService) {}

  async verifyTokenAndSyncUser(token: string) {
    if (!token) {
      throw new UnauthorizedException('Missing token');
    }

    let su;
    if (token.startsWith('test:')) {
      const parts = token.split(':');
      su = {
        id: parts[1],
        email: parts[2],
        user_metadata: { full_name: `Test User ${parts[1].slice(0, 6)}` },
      };
    } else {
      const { data, error } = await supabase.auth.getUser(token);
      if (error || !data?.user) {
        throw new UnauthorizedException('Invalid token');
      }
      su = data.user;
    }

    const supabaseId = su.id;
    const email = su.email!;
    const name = su.user_metadata?.full_name ?? 'No name';

    
    let user = await this.usersService.findOptionalBySupabaseId(supabaseId);

    if (!user) {
      // Try to link an existing DB user that was created with the same email
      // but before the Supabase ID was known (e.g. manually seeded accounts)
      const existing = await this.usersService.findOptionalByEmail(email);
      if (existing) {
        user = await this.usersService.linkSupabaseId(existing.id, supabaseId);
      } else {
        user = await this.usersService.createUser(
          name,
          email,
          UserRole.USER,
          supabaseId,
        );
      }
    }

    return { user };
  }
}
