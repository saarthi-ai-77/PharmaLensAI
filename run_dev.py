import os
import sys
import shutil
import subprocess
import time
import signal

ROOT_DIR = os.path.abspath(os.path.dirname(__file__))
BACKEND_DIR = os.path.join(ROOT_DIR, "backend")
VENV_DIR = os.path.join(BACKEND_DIR, "venv")
VENV_PIP = os.path.join(VENV_DIR, "Scripts", "pip.exe") if os.name == "nt" else os.path.join(VENV_DIR, "bin", "pip")
VENV_PYTHON = os.path.join(VENV_DIR, "Scripts", "python.exe") if os.name == "nt" else os.path.join(VENV_DIR, "bin", "python")

processes = []

def log(msg):
    print(f"\n[ORCHESTRATOR] {msg}\n")

def setup_backend_venv():
    """Sets up Python virtual environment and installs dependencies"""
    if not os.path.exists(VENV_DIR):
        log("Creating python virtual environment in backend/venv...")
        subprocess.run([sys.executable, "-m", "venv", VENV_DIR], check=True)
    
    log("Upgrading pip and installing backend dependencies...")
    subprocess.run([VENV_PIP, "install", "--upgrade", "pip"], check=True)
    subprocess.run([VENV_PIP, "install", "-r", os.path.join(BACKEND_DIR, "requirements.txt")], check=True)
    log("Backend dependencies installed successfully.")

def setup_frontend():
    """Installs npm packages in the frontend directory"""
    log("Installing frontend npm dependencies...")
    subprocess.run("npm install", shell=True, cwd=os.path.join(ROOT_DIR, "frontend"), check=True)
    log("Frontend npm dependencies installed.")

def start_dev_servers():
    """Runs FastAPI backend and Next.js frontend concurrently"""
    log("Starting development servers...")
    
    # 1. Start FastAPI Backend (Port 8000)
    backend_cmd = [VENV_PYTHON, os.path.join(BACKEND_DIR, "run.py")]
    log(f"Starting Backend: {' '.join(backend_cmd)}")
    p_backend = subprocess.Popen(
        backend_cmd,
        cwd=BACKEND_DIR,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1
    )
    processes.append((p_backend, "BACKEND"))

    # 2. Start Next.js Frontend (Port 3000)
    frontend_cmd = "npm run dev"
    log(f"Starting Frontend: {frontend_cmd}")
    p_frontend = subprocess.Popen(
        frontend_cmd,
        shell=True,
        cwd=os.path.join(ROOT_DIR, "frontend"),
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1
    )
    processes.append((p_frontend, "FRONTEND"))

def stream_logs():
    """Simple thread-like log streaming from child processes"""
    # Set non-blocking reads on Windows is complex, so we will read in a basic loop
    # or just print until user interrupts.
    # To keep it simple, we check poll() status and print.
    import threading
    
    def log_reader(pipe, prefix):
        try:
            for line in iter(pipe.readline, ''):
                print(f"[{prefix}] {line.strip()}")
        except Exception:
            pass

    threads = []
    for proc, name in processes:
        t = threading.Thread(target=log_reader, args=(proc.stdout, name))
        t.daemon = True
        t.start()
        threads.append(t)
        
    log("Servers are now running. Press Ctrl+C to terminate both.")
    try:
        while True:
            # Check if either process has died
            for proc, name in processes:
                if proc.poll() is not None:
                    log(f"Process {name} terminated with code {proc.returncode}")
                    return
            time.sleep(1)
    except KeyboardInterrupt:
        log("Received interrupt signal. Shutting down...")

def cleanup():
    """Terminates all running processes"""
    for proc, name in processes:
        log(f"Terminating process {name}...")
        if os.name == "nt":
            # On Windows, taskkill is more reliable for tree kills (shell=True processes)
            subprocess.run(f"taskkill /F /T /PID {proc.pid}", shell=True, stderr=subprocess.DEVNULL)
        else:
            proc.terminate()
            proc.wait()
    log("Cleanup complete.")
if __name__ == "__main__":
    try:
        # Setup Virtualenv and install backend requirements
        setup_backend_venv()
        # Install npm modules
        setup_frontend()
        # Launch servers
        start_dev_servers()
        # Stream output
        stream_logs()
    except Exception as e:
        log(f"An error occurred: {e}")
    finally:
        cleanup()
