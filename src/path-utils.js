const path = require('node:path');

function toPosixPath(filePath) {
  return filePath.split(path.sep).join('/');
}

function relativePath(rootPath, targetPath) {
  const relative = path.relative(rootPath, targetPath);
  return toPosixPath(relative || '.');
}

function sanitizeRemote(remoteUrl) {
  const value = remoteUrl.trim();
  // Keep local paths intact. SCP-style SSH remotes may include a login name.
  if (!value.includes('://') && !/^https?:/i.test(value)) {
    if (/^[^/:]+:[^/]*@[^/]+:/.test(value)) {
      return undefined;
    }
    return /^[^/:\\]+:(?![/\\])/.test(value) ? value.split(/[?#]/, 1)[0] : value;
  }
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) {
    return undefined;
  }
  let url;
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

function toBrowserUrl(remoteUrl) {
  const value = remoteUrl.trim();

  // git@github.com:owner/repository.git
  const scpStyle = !value.includes('://') ? value.match(/^(?:[^@]+@)?([^:/]+):(.+)$/) : undefined;
  if (scpStyle) {
    return `https://${scpStyle[1]}/${stripGitSuffix(scpStyle[2])}`;
  }

  try {
    const parsed = new URL(value);
    const repositoryPath = stripGitSuffix(parsed.pathname.replace(/^\/+/, ''));
    if (parsed.protocol === 'ssh:') {
      return `https://${parsed.host}/${repositoryPath}`;
    }
    return `${parsed.protocol}//${parsed.host}/${repositoryPath}`;
  } catch {
    return stripGitSuffix(value);
  }
}

function toMarkdownLink(relativeFilePath) {
  const label = relativeFilePath.replace(/([\\[\]])/g, String.raw`\$1`);
  const destination = relativeFilePath.split('/').map(encodePathSegment).join('/');
  return `[${label}](${destination})`;
}

function toPermanentGitUrl(remoteUrl, revision, repositoryPath, options = {}) {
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

function toPathList(relativePaths, format) {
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

function toCodePosition(filePath, line, column) {
  return `${filePath}:${line}:${column}`;
}

function templatePlaceholders(template) {
  return [
    ...new Set([...template.matchAll(/\$\{([A-Za-z][A-Za-z0-9]*)\}/g)].map((match) => match[1]))
  ];
}

function renderTemplate(template, variables) {
  return template.replace(/\$\{([A-Za-z][A-Za-z0-9]*)\}/g, (placeholder, name) =>
    Object.hasOwn(variables, name) ? String(variables[name]) : placeholder
  );
}

function encodePathSegment(segment) {
  return encodeURIComponent(segment).replace(
    /[!'()*]/g,
    (character) => `%${character.codePointAt(0).toString(16).toUpperCase()}`
  );
}

function stripGitSuffix(value) {
  return value.replace(/\.git$/i, '');
}

function stripTrailingSlashes(value) {
  let end = value.length;
  while (end > 0 && value[end - 1] === '/') {
    end -= 1;
  }
  return value.slice(0, end);
}

module.exports = {
  relativePath,
  sanitizeRemote,
  toBrowserUrl,
  toMarkdownLink,
  toPermanentGitUrl,
  toPathList,
  toCodePosition,
  templatePlaceholders,
  renderTemplate
};
