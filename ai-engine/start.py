#!/usr/bin/env python3
"""
Railways AI Engine - Startup Script

This script starts the FastAPI-based AI optimization engine for railway traffic management.
Requires Python 3.8+ and all dependencies from requirements.txt
"""

import sys
import os
import subprocess
import asyncio
from pathlib import Path

def check_python_version():
    """Check if Python version is compatible"""
    if sys.version_info < (3, 8):
        print("Error: Python 3.8 or higher is required")
        sys.exit(1)
    print(f"✓ Python {sys.version.split()[0]} detected")

def install_dependencies():
    """Install required Python packages"""
    print("Installing dependencies...")
    try:
        subprocess.check_call([
            sys.executable, "-m", "pip", "install", "-r", "requirements.txt"
        ])
        print("✓ Dependencies installed successfully")
    except subprocess.CalledProcessError as e:
        print(f"Error installing dependencies: {e}")
        sys.exit(1)

def create_logs_directory():
    """Create logs directory if it doesn't exist"""
    logs_dir = Path("logs")
    logs_dir.mkdir(exist_ok=True)
    print("✓ Logs directory ready")

def create_env_file():
    """Create .env file from .env.example if it doesn't exist"""
    env_file = Path(".env")
    env_example = Path(".env.example")
    
    if not env_file.exists() and env_example.exists():
        env_file.write_text(env_example.read_text())
        print("✓ Created .env file from template")
    elif env_file.exists():
        print("✓ .env file exists")
    else:
        print("⚠ No .env or .env.example file found")

def start_server():
    """Start the FastAPI server"""
    print("\n🚀 Starting Railways AI Engine...")
    print("Server will be available at: http://localhost:8000")
    print("API Documentation: http://localhost:8000/docs")
    print("Press Ctrl+C to stop the server\n")
    
    try:
        # Use uvicorn to start the server
        subprocess.run([
            sys.executable, "-m", "uvicorn", 
            "main:app", 
            "--host", "0.0.0.0", 
            "--port", "8000", 
            "--reload"
        ])
    except KeyboardInterrupt:
        print("\n🛑 Server stopped by user")
    except Exception as e:
        print(f"Error starting server: {e}")
        sys.exit(1)

def main():
    """Main startup function"""
    print("=== Railways AI Engine Startup ===\n")
    
    check_python_version()
    create_logs_directory()
    create_env_file()
    
    # Ask user if they want to install dependencies
    response = input("Install/update dependencies? (y/n): ").lower().strip()
    if response in ['y', 'yes', '']:
        install_dependencies()
    
    print("\n" + "="*50)
    start_server()

if __name__ == "__main__":
    main()