#!/usr/bin/env python3
"""
Puente: Arduino RFID → Servidor Web
Lee tarjetas del Arduino y las envía al servidor web via HTTP
"""

import serial
import serial.tools.list_ports
import requests
import time

SERIAL_BAUDRATE = 9600
API_BASE = 'http://localhost/arcade'

def find_arduino_port():
    ports = serial.tools.list_ports.comports()
    for port in ports:
        if 'Arduino' in port.description or 'USB' in port.description:
            return port.device
    
    if len(ports) > 0:
        print("Puertos disponibles:")
        for i, port in enumerate(ports):
            print(f"  [{i}] {port.device}")
        choice = input("Selecciona puerto: ")
        if choice.isdigit():
            return ports[int(choice)].device
    return None

def main():
    print("=" * 50)
    print("  Arduino RFID → Servidor Web")
    print("=" * 50)
    
    port = find_arduino_port()
    if not port:
        print("❌ Arduino no encontrado")
        return
    
    ser = serial.Serial(port, SERIAL_BAUDRATE, timeout=1)
    time.sleep(2)
    print(f"✓ Conectado a {port}")
    print("✓ Esperando tarjetas RFID...\n")
    
    try:
        while True:
            if ser.in_waiting > 0:
                line = ser.readline().decode('utf-8', errors='ignore').strip()
                
                if line.startswith("CARD:"):
                    rfid = line.split(":")[1]
                    print(f"\n🎴 Tarjeta detectada: {rfid}")
                    
                    try:
                        # Notificar al servidor web
                        response = requests.post(
                            f'{API_BASE}/scan_card.php',
                            json={'rfid': rfid},
                            timeout=3
                        )
                        
                        if response.status_code == 200:
                            data = response.json()
                            if data.get('success'):
                                print(f"✓ Usuario: {data['user']} | Créditos: {data['score']}")
                            else:
                                print(f"❌ {data.get('error', 'Error desconocido')}")
                        else:
                            print(f"❌ Error HTTP: {response.status_code}")
                    
                    except Exception as e:
                        print(f"❌ Error: {e}")
                    
                    print()
            
            time.sleep(0.01)
    
    except KeyboardInterrupt:
        print("\n\n⚠️ Cerrando...")
    finally:
        ser.close()
        print("✓ Desconectado")

if __name__ == "__main__":
    main()
