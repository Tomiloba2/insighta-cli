#!/usr/bin/env node


import { Command } from 'commander';
import dotenv from 'dotenv';
import chalk from 'chalk';

import { StorageService } from './services/storage.js';
import { ApiService } from './services/api.js';
import { AuthService } from './services/auth.js';
import { registerProfilesCommands } from './commands/profiles.js';
import { registerTopLevelAuth } from './commands/auth.js';

// Load environment variables
dotenv.config();

const program = new Command();

// Setup
const storage = new StorageService();
const apiService = new ApiService(storage);
const authService = new AuthService(apiService, storage);

// Configure CLI
program
    .name('insighta')
    .description('Insighta Labs+ CLI - Profile Intelligence System')
    .version('1.0.0');

// Register commands
registerTopLevelAuth(program, authService);
registerProfilesCommands(program, apiService);

// Error handling
program.configureOutput({
    outputError: (str, write) => write(chalk.red(str)),
});

// Parse arguments
program.parse(process.argv);

// Show help if no command provided
if (!process.argv.slice(2).length) {
    program.outputHelp();
}