import Table from 'cli-table3';
import chalk from 'chalk';

export function formatProfileTable(profiles: any[]): string {
  const table = new Table({
    head: [
      chalk.cyan('ID'),
      chalk.cyan('Name'),
      chalk.cyan('Gender'),
      chalk.cyan('Age'),
      chalk.cyan('Country'),
      chalk.cyan('Created At'),
    ],
    style: { compact: true },
  });

  profiles.forEach((profile) => {
    table.push([
      profile.id.slice(0, 8) + '...',
      profile.name,
      profile.gender || 'N/A',
      profile.age?.toString() || 'N/A',
      profile.country_name || 'N/A',
      new Date(profile.created_at).toLocaleDateString(),
    ]);
  });

  return table.toString();
}

export function formatSingleProfile(profile: any): string {
  return `
${chalk.bold.cyan('Profile Details')}
${chalk.dim('━'.repeat(40))}

${chalk.bold('ID:')}      ${profile.id}
${chalk.bold('Name:')}    ${profile.name}
${chalk.bold('Gender:')}  ${profile.gender || 'N/A'} ${profile.gender_probability ? `(${Math.round(profile.gender_probability * 100)}%)` : ''}
${chalk.bold('Age:')}     ${profile.age || 'N/A'} ${profile.age_group ? `(${profile.age_group})` : ''}
${chalk.bold('Country:')} ${profile.country_name || 'N/A'} ${profile.country_probability ? `(${Math.round(profile.country_probability * 100)}%)` : ''}
${chalk.bold('Created:')} ${new Date(profile.created_at).toLocaleString()}
`;
}

export function formatPaginationInfo(
  page: number,
  limit: number,
  total: number,
  totalPages: number
): string {
  return `
${chalk.dim('━'.repeat(40))}
${chalk.yellow(`Page ${page} of ${totalPages}`)} | ${chalk.yellow(`${total}`)} total items | ${chalk.yellow(`${limit}`)} per page
`;
}