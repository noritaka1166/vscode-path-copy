import path from 'node:path';

export type TemplateVariables = Record<string, string | number | undefined>;

interface LinkOptions {
  isDirectory?: boolean;
  startLine?: number;
  endLine?: number;
}

function toPosixPath(filePath: string) {
  return filePath.split(path.sep).join('/');
}

export function relativePath(rootPath: string, targetPath: string) {
  const relative = path.relative(rootPath, targetPath);
  return toPosixPath(relative || '.');
}

export function sanitizeRemote(remoteUrl: string) {
  const value = remoteUrl.trim();
  // Keep local paths intact. SCP-style SSH remotes may include a login name.
  if (!value.includes('://') && !/^https?:/i.test(value)) {
    if (/^[^/:]+:[^/@]*@[^/]+:/.test(value)) {
      return undefined;
    }
    return /^(?![A-Za-z]:[/\\])[^/:\\]+:/.test(value) ? value.split(/[?#]/, 1)[0] : value;
  }
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) {
    return undefined;
  }
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return undefined;
  }
  url.password = '';
  if (url.protocol !== 'ssh:') {
    url.username = '';
  }
  url.search = '';
  url.hash = '';
  return url.href;
}

export function toBrowserUrl(remoteUrl: string) {
  const value = remoteUrl.trim();

  // git@github.com:owner/repository.git
  const scpStyle = !value.includes('://') ? /^(?:[^@]+@)?([^:/]+):(.+)$/.exec(value) : undefined;
  if (scpStyle) {
    return `https://${scpStyle[1]}/${stripGitSuffix(stripTrailingSlashes(scpStyle[2].replace(/^\/+/, '')))}`;
  }

  try {
    const parsed = new URL(value);
    const repositoryPath = stripGitSuffix(
      stripTrailingSlashes(parsed.pathname).replace(/^\/+/, '')
    );
    if (parsed.protocol === 'ssh:') {
      return `https://${parsed.host}/${repositoryPath}`;
    }
    return `${parsed.protocol}//${parsed.host}/${repositoryPath}`;
  } catch {
    return stripGitSuffix(value);
  }
}

export function toMarkdownLink(relativeFilePath: string) {
  const label = relativeFilePath.replace(/([\\[\]])/g, String.raw`\$1`);
  const destination = relativeFilePath.split('/').map(encodePathSegment).join('/');
  return `[${label}](${destination})`;
}

export function toPermanentGitUrl(
  remoteUrl: string,
  revision: string,
  repositoryPath: string,
  options: LinkOptions = {}
) {
  const url = new URL(toBrowserUrl(remoteUrl));
  const isGitLab = /(^|[.-])gitlab(?:[.-]|$)/i.test(url.hostname);
  const view = options.isDirectory ? 'tree' : 'blob';
  const filePath =
    repositoryPath === '.' ? '' : `/${repositoryPath.split('/').map(encodePathSegment).join('/')}`;
  const separator = isGitLab ? '/-/' : '/';
  url.pathname = `${stripTrailingSlashes(url.pathname)}${separator}${view}/${encodePathSegment(revision)}${filePath}`;
  if (!options.isDirectory && options.startLine) {
    let lineRange = `L${options.startLine}`;
    if (options.endLine && options.endLine !== options.startLine) {
      if (isGitLab) {
        lineRange = `L${options.startLine}-${options.endLine}`;
      } else {
        lineRange = `L${options.startLine}-L${options.endLine}`;
      }
    }
    url.hash = lineRange;
  }
  return url.toString();
}

export function toPathList(relativePaths: string[], format: 'json' | 'markdown' | 'lines') {
  if (format === 'json') {
    return JSON.stringify(relativePaths, null, 2);
  }
  if (format === 'markdown') {
    return relativePaths
      .map((relativePath) => `- \`${relativePath.replaceAll('`', '\\`')}\``)
      .join('\n');
  }
  return relativePaths.join('\n');
}

export function toCodePosition(filePath: string, line: number, column: number) {
  return `${filePath}:${line}:${column}`;
}

export function templatePlaceholders(template: string) {
  return [
    ...new Set([...template.matchAll(/\$\{([A-Za-z][A-Za-z0-9]*)\}/g)].map((match) => match[1]))
  ];
}

export function renderTemplate(template: string, variables: TemplateVariables) {
  return template.replace(/\$\{([A-Za-z][A-Za-z0-9]*)\}/g, (placeholder, name) =>
    Object.hasOwn(variables, name) ? String(variables[name]) : placeholder
  );
}

function encodePathSegment(segment: string) {
  return encodeURIComponent(segment).replace(
    /[!'()*]/g,
    (character) => `%${character.codePointAt(0)?.toString(16).toUpperCase()}`
  );
}

function stripGitSuffix(value: string) {
  return value.replace(/\.git$/i, '');
}

function stripTrailingSlashes(value: string) {
  let end = value.length;
  while (end > 0 && value[end - 1] === '/') {
    end -= 1;
  }
  return value.slice(0, end);
}
