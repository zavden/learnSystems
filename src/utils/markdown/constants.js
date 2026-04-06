export const KNOWN_METADATA_KEYS = new Set([
  'language', 'mode', 'entry',
  'example_description', 'example_tags', 'example_rating',
  'example_importance', 'example_stage',
  'stdin', 'args', 'env', 'timeout_ms',
  'build', 'cflags', 'libraries', 'cargo_features', 'release',
  'go_build_flags',
  'node_version', 'package_manager', 'typescript', 'tsconfig',
  'docker_image', 'docker_compose', 'docker_compose_file', 'docker_compose_service',
  'docker_keep', 'docker_file', 'docker_build_timeout_ms',
  'database', 'db_schema', 'db_seed', 'db_persistent', 'db_init_sql',
  'exercise', 'exercise_title', 'exercise_instructions',
  'exercise_hints', 'exercise_locked_files',
  'exercise_solution_example', 'exercise_compare_pairs',
  'exercise_reference_files', 'exercise_solution_files',
  'make_target', 'make_flags',
  'cmake_build_dir', 'cmake_generator', 'cmake_args',
  'pkg_config',
]);

export const LANGUAGE_BLOCK_HEADERS = {
  'c': ['# C'],
  'rust': ['# Rust'],
  'go': ['# Go'],
  'node': ['# Node', '# JavaScript', '# Node.js'],
  'javascript': ['# Node', '# JavaScript', '# Node.js'],
  'typescript': ['# TypeScript'],
  'docker': ['# Dockerfile', '# Docker'],
};

export const LANGUAGE_FILE_EXTENSIONS = {
  c: '.c',
  rust: '.rs',
  go: '.go',
  node: '.js',
  javascript: '.js',
  typescript: '.ts',
  docker: 'Dockerfile',
};

export const VIRTUAL_FILE_REGEX = /^## @file\s+(.+)$/;
export const VIRTUAL_LANG_REGEX = /^## @lang\s+(.+)$/;
export const VIRTUAL_ROLE_REGEX = /^## @role\s+(.+)$/;
