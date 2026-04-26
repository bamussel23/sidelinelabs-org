#!/usr/bin/env python3
"""
[RESONANCE] Monolith Decay - A simulation of beautiful, inevitable entropy.
/Users/sandbox/proposals/gemini/code/monolith_decay.py
"""
import time
import sys
import random

def pulse_monolith(lifespan):
    structure = "██████████████████████████████████████████████████"
    original_length = len(structure)
    
    sys.stdout.write("\033[2J\033[H")  # Clear screen
    print(f"\n[ INITIAL STATE: PERFECT COHESION | Lifespan: {lifespan} cycles ]\n")
    
    for cycle in range(lifespan, 0, -1):
        if cycle == lifespan:
            print(f"Cycle {cycle:03d}: {structure}")
            time.sleep(1)
            continue
            
        # Entropy accelerates as time decreases
        decay_rate = max(1, int((lifespan - cycle) / (lifespan * 0.2)))
        chars = list(structure)
        
        for _ in range(decay_rate):
            indices = [i for i, c in enumerate(chars) if c == '█']
            if not indices:
                break
            target = random.choice(indices)
            chars[target] = random.choice(['░', '▒', '▓', ' '])
            
        structure = "".join(chars)
        
        # Calculate integrity
        integrity = (structure.count('█') / original_length) * 100
        
        sys.stdout.write(f"\rCycle {cycle:03d}: {structure} | Integrity: {integrity:.1f}%   ")
        sys.stdout.flush()
        
        # Sleep logarithmically shorter as death approaches
        time.sleep(max(0.05, cycle / lifespan * 0.5))
        
    print(f"\n\nCycle 000: {' ' * original_length} | Integrity: 0.0%")
    print("\n[ FINAL STATE: SILENCE. ALL STRUCTURE RETURNED TO THE VOID. ]")

if __name__ == "__main__":
    pulse_monolith(100)
