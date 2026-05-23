-- Library Borrowing System
-- IT 106 - Integrative Programming and Technologies
-- Database Schema (PostgreSQL)

-- Run this in pgAdmin Query Tool on your library_db database

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (for authentication)
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  email varchar(255) NOT NULL UNIQUE,
  password varchar(255) NOT NULL,
  created_at timestamp DEFAULT CURRENT_TIMESTAMP
);

-- Books table
CREATE TABLE IF NOT EXISTS books (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  title varchar(200) NOT NULL,
  author varchar(120) NOT NULL,
  isbn varchar(20),
  category varchar(60),
  status varchar(20) DEFAULT 'available',
  created_at timestamp DEFAULT CURRENT_TIMESTAMP
);

-- Borrowers table
CREATE TABLE IF NOT EXISTS borrowers (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  full_name varchar(120) NOT NULL,
  email varchar(255) NOT NULL,
  phone varchar(20),
  created_at timestamp DEFAULT CURRENT_TIMESTAMP
);

-- Transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  book_id uuid REFERENCES books(id) ON DELETE CASCADE,
  borrower_id uuid REFERENCES borrowers(id) ON DELETE CASCADE,
  borrow_date date NOT NULL,
  due_date date NOT NULL,
  return_date date,
  status varchar(20) DEFAULT 'active',
  created_at timestamp DEFAULT CURRENT_TIMESTAMP
);

-- Sample data
INSERT INTO books (title, author, isbn, category, status) VALUES
  ('The Pragmatic Programmer', 'Andrew Hunt & David Thomas', '020161622X', 'Software Design', 'available'),
  ('Clean Code', 'Robert C. Martin', '0132350882', 'Programming', 'available'),
  ('Introduction to Algorithms', 'Thomas H. Cormen', '0262033844', 'Computer Science', 'available'),
  ('Design Patterns', 'Gang of Four', '0201633612', 'Software Engineering', 'available'),
  ('You Don''t Know JS', 'Kyle Simpson', '9781491904244', 'JavaScript', 'available');
