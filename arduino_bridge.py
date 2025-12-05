#!/usr/bin/env python3
"""
Puente Serial entre Arduino UNO y Base de Datos MySQL
Compatible con Windows, Mac y Linux
"""

import serial
import serial.tools.list_ports
import mysql.connector
from datetime import datetime
import time
import sys

# ==================== CONFIGURACIÓN ====================
# Configuración de Base de Datos
DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',
    'password': '',  # Cambia si tienes contraseña
    'database': 'ClassArcade'
}

# Configuración Serial
SERIAL_BAUDRATE = 9600
SERIAL_TIMEOUT = 1

# ==================== FUNCIONES ====================

def find_arduino_port():
    """Encuentra automáticamente el puerto del Arduino"""
    print("🔍 Buscando Arduino UNO...")
    ports = serial.tools.list_ports.comports()
    
    for port in ports:
        # Buscar Arduino por descripción
        if 'Arduino' in port.description or 'CH340' in port.description or 'USB Serial' in port.description:
            print(f"✓ Arduino encontrado en: {port.device}")
            return port.device
    
    # Si no encuentra automáticamente, mostrar puertos disponibles
    print("\n❌ No se detectó Arduino automáticamente.")
    print("Puertos disponibles:")
    for i, port in enumerate(ports):
        print(f"  [{i}] {port.device} - {port.description}")
    
    if len(ports) > 0:
        choice = input("\nSelecciona el número del puerto (o Enter para salir): ")
        if choice.isdigit() and 0 <= int(choice) < len(ports):
            return ports[int(choice)].device
    
    return None

def connect_database():
    """Conectar a la base de datos"""
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        print("✓ Conectado a MySQL")
        return conn
    except mysql.connector.Error as err:
        print(f"❌ Error de MySQL: {err}")
        return None

def verify_card(db_conn, rfid):
    """Verificar tarjeta en la base de datos"""
    try:
        cursor = db_conn.cursor(dictionary=True)
        query = "SELECT * FROM Puntos WHERE rf_id = %s"
        cursor.execute(query, (rfid,))
        result = cursor.fetchone()
        cursor.close()
        return result
    except mysql.connector.Error as err:
        print(f"❌ Error en verify_card: {err}")
        return None

def update_score(db_conn, rfid, points, action):
    """Actualizar puntuación en la base de datos"""
    try:
        cursor = db_conn.cursor()
        
        # Actualizar puntos
        query = """
            UPDATE Puntos 
            SET score = score + %s, 
                last_sesion = NOW(),
                last_game = %s
            WHERE rf_id = %s
        """
        cursor.execute(query, (points, action, rfid))
        db_conn.commit()
        cursor.close()
        return True
    except mysql.connector.Error as err:
        print(f"❌ Error en update_score: {err}")
        return False

def process_arduino_message(db_conn, message):
    """Procesar mensajes del Arduino"""
    message = message.strip()
    
    if message.startswith("VERIFY:"):
        # Arduino solicita verificar tarjeta
        rfid = message.split(":")[1]
        print(f"\n📋 Verificando tarjeta: {rfid}")
        
        user = verify_card(db_conn, rfid)
        
        if user:
            response = f"USER:{user['user']}:{user['score']}"
            print(f"✓ Usuario: {user['user']} | Créditos: {user['score']}")
            return response
        else:
            print("❌ Tarjeta no registrada")
            return "ERROR:Tarjeta no registrada"
    
    elif message.startswith("START:"):
        # Arduino inicia juego, descontar créditos
        parts = message.split(":")
        rfid = parts[1]
        cost = int(parts[2])
        
        print(f"\n🎮 Iniciando juego - RFID: {rfid} | Costo: {cost}")
        
        if update_score(db_conn, rfid, -cost, "game_start"):
            print("✓ Créditos descontados")
            return "OK:game_started"
        else:
            print("❌ Error al descontar créditos")
            return "ERROR:No se pudo iniciar"
    
    elif message.startswith("END:"):
        # Arduino termina juego, agregar tickets
        parts = message.split(":")
        rfid = parts[1]
        score = int(parts[2])
        tickets = int(parts[3])
        
        print(f"\n🏁 Juego terminado - RFID: {rfid}")
        print(f"   Puntos: {score} | Tickets: {tickets}")
        
        if update_score(db_conn, rfid, tickets, "game_end"):
            print("✓ Tickets agregados")
            return "OK:tickets_added"
        else:
            print("❌ Error al agregar tickets")
            return "ERROR:No se pudo actualizar"
    
    elif message.startswith("[") or message.startswith("="):
        # Mensajes de log del Arduino
        print(message)
        return None
    
    elif message == "PING":
        return "PONG"
    
    return None

def main():
    print("=" * 60)
    print("   🎮 ClassArcade - Puente Serial Arduino → MySQL")
    print("=" * 60)
    print()
    
    # Encontrar puerto del Arduino
    port = find_arduino_port()
    if not port:
        print("❌ No se pudo encontrar el Arduino")
        sys.exit(1)
    
    # Conectar a base de datos
    db_conn = connect_database()
    if not db_conn:
        print("❌ No se pudo conectar a MySQL")
        sys.exit(1)
    
    # Conectar al Arduino
    try:
        ser = serial.Serial(port, SERIAL_BAUDRATE, timeout=SERIAL_TIMEOUT)
        time.sleep(2)  # Esperar a que Arduino reinicie
        print(f"✓ Conectado a Arduino en {port}")
        print("\n" + "=" * 60)
        print("✓ Sistema listo - Esperando comandos del Arduino...")
        print("=" * 60 + "\n")
    except serial.SerialException as e:
        print(f"❌ Error al conectar con Arduino: {e}")
        db_conn.close()
        sys.exit(1)
    
    # Loop principal
    try:
        while True:
            if ser.in_waiting > 0:
                # Leer línea del Arduino
                line = ser.readline().decode('utf-8', errors='ignore').strip()
                
                if line:
                    # Procesar mensaje
                    response = process_arduino_message(db_conn, line)
                    
                    # Enviar respuesta si es necesario
                    if response:
                        ser.write((response + '\n').encode('utf-8'))
                        time.sleep(0.1)
            
            time.sleep(0.01)
    
    except KeyboardInterrupt:
        print("\n\n⚠️  Cerrando sistema...")
    except Exception as e:
        print(f"\n❌ Error: {e}")
    finally:
        ser.close()
        db_conn.close()
        print("✓ Conexiones cerradas")
        print("👋 ¡Hasta luego!")

if __name__ == "__main__":
    main()