import ora, { Ora } from 'ora';

let spinner: Ora | null = null;

export function startLoader(text: string): void {
    spinner = ora({
        text,
        color: 'cyan',
        spinner: 'dots',
    }).start();
}

export function stopLoader(success?: boolean, message?: string): void {
    if (spinner) {
        if (success === true) {
            spinner.succeed(message || 'Done!');
        } else if (success === false) {
            spinner.fail(message || 'Failed!');
        } else {
            spinner.stop();
        }
        spinner = null;
    }
}

export async function withLoader<T>(text: string, fn: () => Promise<T>): Promise<T> {
    startLoader(text);
    try {
        const result = await fn();
        stopLoader(true);
        return result;
    } catch (error) {
        stopLoader(false, error instanceof Error ? error.message : 'Failed');
        throw error;
    }
}