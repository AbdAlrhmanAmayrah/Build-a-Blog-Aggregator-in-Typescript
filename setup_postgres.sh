#!/bin/bash

echo "Updating packages..."
sudo apt update

echo "Installing PostgreSQL..."
sudo apt install -y postgresql postgresql-contrib

echo "Checking version..."
psql --version

echo "Setting postgres user password..."
echo "postgres:postgres" | sudo chpasswd

echo "Starting PostgreSQL service..."
sudo service postgresql start

echo "Creating database..."
sudo -u postgres psql << 'PSQL_EOF'
CREATE DATABASE gator;
\c gator
ALTER USER postgres PASSWORD 'postgres';
SELECT version();
\q
PSQL_EOF

echo "PostgreSQL setup complete!"
echo "Database 'gator' created with user 'postgres' and password 'postgres'"
