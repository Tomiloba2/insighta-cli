import { Command } from 'commander';
import { ApiService } from '../services/api.js';
import { formatProfileTable, formatSingleProfile, formatPaginationInfo } from '../utils/display.js';
import { withLoader } from '../utils/loader.js';
import fs from 'fs/promises';
import path from 'path';

export function registerProfilesCommands(program: Command, apiService: ApiService): void {
    const profilesCommand = program.command('profiles').description('Manage profiles');

    profilesCommand
        .command('list')
        .description('List profiles with filters')
        .option('--gender <gender>', 'Filter by gender (male/female)')
        .option('--country <country>', 'Filter by country code')
        .option('--age-group <group>', 'Filter by age group (child/youth/adult/senior)')
        .option('--min-age <age>', 'Minimum age', parseInt)
        .option('--max-age <age>', 'Maximum age', parseInt)
        .option('--sort-by <field>', 'Sort field (name/age/created_at)')
        .option('--order <order>', 'Sort order (asc/desc)', 'asc')
        .option('--page <page>', 'Page number', parseInt, 1)
        .option('--limit <limit>', 'Items per page', parseInt, 10)
        .action(async (options) => {
            try {
                const result = await withLoader('Fetching profiles...', () =>
                    apiService.listProfiles({
                        page: options.page,
                        limit: options.limit,
                        gender: options.gender,
                        country: options.country,
                        age_group: options.ageGroup,
                        min_age: options.minAge,
                        max_age: options.maxAge,
                        sort_by: options.sortBy,
                        order: options.order,
                    })
                );

                if (result.data.length === 0) {
                    console.log('\nNo profiles found.');
                    return;
                }

                console.log(formatProfileTable(result.data));
                console.log(formatPaginationInfo(result.page, result.limit, result.total, result.total_pages));
            } catch (error) {
                console.error('Failed to list profiles:', error instanceof Error ? error.message : String(error));
                process.exit(1);
            }
        });

    profilesCommand
        .command('get <id>')
        .description('Get profile by ID')
        .action(async (id) => {
            try {
                const profile = await withLoader('Fetching profile...', () => apiService.getProfile(id));
                console.log(formatSingleProfile(profile));
            } catch (error) {
                console.error('Failed to get profile:', error instanceof Error ? error.message : String(error));
                process.exit(1);
            }
        });

    profilesCommand
        .command('search <query>')
        .description('Search profiles using natural language')
        .option('--page <page>', 'Page number', parseInt, 1)
        .option('--limit <limit>', 'Items per page', parseInt, 10)
        .action(async (query, options) => {
            try {
                const result = await withLoader('Searching profiles...', () =>
                    apiService.searchProfiles(query, {
                        page: options.page,
                        limit: options.limit,
                    })
                );

                if (result.data.length === 0) {
                    console.log(`\nNo results found for: "${query}"`);
                    return;
                }

                console.log(`\n📊 Search results for: "${query}"\n`);
                console.log(formatProfileTable(result.data));
                console.log(formatPaginationInfo(result.page, result.limit, result.total, result.total_pages));
            } catch (error) {
                console.error('Search failed:', error instanceof Error ? error.message : String(error));
                process.exit(1);
            }
        });

    profilesCommand
        .command('create')
        .description('Create a new profile (admin only)')
        .requiredOption('--name <name>', 'Profile name')
        .option('--gender <gender>', 'Gender (male/female)')
        .option('--age <age>', 'Age', parseInt)
        .option('--country-id <id>', 'Country ID')
        .action(async (options) => {
            try {
                const profile = await withLoader('Creating profile...', () =>
                    apiService.createProfile({
                        name: options.name,
                        gender: options.gender,
                        age: options.age,
                        country_id: options.countryId,
                    })
                );
                console.log(`\n✅ Profile created successfully!`);
                console.log(formatSingleProfile(profile));
            } catch (error) {
                console.error('Failed to create profile:', error instanceof Error ? error.message : String(error));
                process.exit(1);
            }
        });

    profilesCommand
        .command('export')
        .description('Export profiles to CSV')
        .option('--format <format>', 'Export format (csv)', 'csv')
        .option('--gender <gender>', 'Filter by gender')
        .option('--country <country>', 'Filter by country')
        .option('--age-group <group>', 'Filter by age group')
        .option('--min-age <age>', 'Minimum age', parseInt)
        .option('--max-age <age>', 'Maximum age', parseInt)
        .action(async (options) => {
            try {
                const params: Record<string, string | number | undefined> = {
                    format: options.format,
                    gender: options.gender,
                    country: options.country,
                    age_group: options.ageGroup,
                    min_age: options.minAge,
                    max_age: options.maxAge,
                };

                const blob = await withLoader('Exporting profiles...', () =>
                    apiService.exportProfiles(params)
                );

                const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
                const filename = `profiles_${timestamp}.csv`;
                const filepath = path.join(process.cwd(), filename);

                const buffer = Buffer.from(await blob.arrayBuffer());
                await fs.writeFile(filepath, buffer);

                console.log(`\n✅ Profiles exported to: ${filepath}`);
            } catch (error) {
                console.error('Export failed:', error instanceof Error ? error.message : String(error));
                process.exit(1);
            }
        });
}