INSERT INTO users (username, email, bio) VALUES
    ('alice', 'alice@blog.com', 'Software engineer and writer'),
    ('bob', 'bob@blog.com', 'DevOps enthusiast'),
    ('carol', 'carol@blog.com', 'Full-stack developer');

INSERT INTO tags (name) VALUES
    ('rust'), ('go'), ('node'), ('databases'), ('docker');

INSERT INTO posts (author_id, title, body, published) VALUES
    (1, 'Getting Started with Rust', 'Rust is a systems programming language...', TRUE),
    (2, 'Docker Best Practices', 'Containers changed how we deploy...', TRUE),
    (3, 'Node.js Streams Explained', 'Streams are a powerful abstraction...', TRUE),
    (1, 'Draft: Advanced Rust Patterns', 'This post is still in progress...', FALSE);

INSERT INTO post_tags (post_id, tag_id) VALUES
    (1, 1), (2, 5), (3, 3), (3, 4), (4, 1);

INSERT INTO comments (post_id, author_id, body) VALUES
    (1, 2, 'Great introduction!'),
    (1, 3, 'I learned a lot from this.'),
    (2, 1, 'Very useful tips.'),
    (3, 2, 'Streams are underrated.');
