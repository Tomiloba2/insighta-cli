import { Command } from 'commander';
import { AuthService } from '../services/auth.js';

export function registerAuthCommands(program: Command, authService: AuthService): void {
    const authCommand = program.command('auth').description('Authentication commands');

    authCommand
        .command('login')
        .description('Login with GitHub')
        .action(async () => {
            try {
                await authService.login();
            } catch (error) {
                console.error('Login failed:', error instanceof Error ? error.message : String(error));
                process.exit(1);
            }
        });

    authCommand
        .command('logout')
        .description('Logout and clear credentials')
        .action(async () => {
            try {
                await authService.logout();
            } catch (error) {
                console.error('Logout failed:', error);
                process.exit(1);
            }
        });

    authCommand
        .command('whoami')
        .description('Show current user info')
        .action(async () => {
            try {
                await authService.whoami();
            } catch (error) {
                console.error('Failed to get user info:', error);
                process.exit(1);
            }
        });
}

// Also export individual commands for top-level access
export function registerTopLevelAuth(program: Command, authService: AuthService): void {
    program
        .command('login')
        .description('Login with GitHub')
        .action(async () => {
            try {
                await authService.login();
            } catch (error) {
                console.error('Login failed:', error instanceof Error ? error.message : String(error));
                process.exit(1);
            }
        });

    program
        .command('logout')
        .description('Logout and clear credentials')
        .action(async () => {
            try {
                await authService.logout();
            } catch (error) {
                console.error('Logout failed:', error);
                process.exit(1);
            }
        });

    program
        .command('whoami')
        .description('Show current user info')
        .action(async () => {
            try {
                await authService.whoami();
            } catch (error) {
                console.error('Failed to get user info:', error);
                process.exit(1);
            }
        });
}