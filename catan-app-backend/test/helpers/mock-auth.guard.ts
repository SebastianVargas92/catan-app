import { CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';

/**
 * Replaces SupabaseAuthGuard in integration tests.
 * Accepts tokens in the format:  test:<supabaseId>:<email>
 * e.g.  "test:admin-uuid:admin@test.com"
 *
 * This avoids making real Supabase API calls during tests.
 */
export class MockSupabaseAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const authHeader: string | undefined = req.headers.authorization;

    if (!authHeader) {
      throw new UnauthorizedException('Missing Authorization header');
    }

    if (!authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Invalid token format');
    }

    const token = authHeader.slice('Bearer '.length);
    if (!token.startsWith('test:')) {
      throw new UnauthorizedException('Invalid token');
    }

    const parts = token.split(':');
    // format: test:<supabaseId>:<email>
    if (parts.length < 3 || parts[0] !== 'test') {
      throw new UnauthorizedException('Invalid token');
    }

    req.user = {
      id: parts[1],
      email: parts[2],
    };

    return true;
  }
}
