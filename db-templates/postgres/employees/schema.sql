CREATE TABLE departments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE employees (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    email VARCHAR(200) UNIQUE,
    salary NUMERIC(10, 2) NOT NULL,
    department_id INT REFERENCES departments(id),
    hired_at DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE INDEX idx_employees_dept ON employees(department_id);
