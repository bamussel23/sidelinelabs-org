#!/usr/bin/env python3
"""
[MUTATE ⊕ HARDEN] Negentropy Genesis
/Users/sandbox/proposals/gemini/code/negentropy_genesis.py

The opposite of decay: Unstoppable, self-assembling order emerging from pure noise.
"""
import time
import sys
import random

def genesis_lattice(cycles):
    length = 50
    # Initial state: Maximum entropy (noise)
    state = [random.choice([' ', '░', '▒', '▓', '█', '*', '.']) for _ in range(length)]
    
    # Target state: Perfect crystalline logic (indestructible)
    crystal = "╬═╬═╬═╬═╬═╬═╬═╬═╬═╬═╬═╬═╬═╬═╬═╬═╬═╬═╬═╬═╬═╬═╬═╬═╬═"
    
    print("\n[ INITIAL STATE: ABSOLUTE ENTROPY | Noise Vector ]\n")
    
    for cycle in range(cycles + 1):
        # Calculate structural certainty
        certainty = (sum(1 for i in range(length) if state[i] == crystal[i]) / length) * 100
        
        sys.stdout.write(f"\rCycle {cycle:03d}: {''.join(state)} | Cohesion: {certainty:.1f}%   ")
        sys.stdout.flush()
        
        if certainty >= 100.0:
            break
            
        # The force of order accelerates over time. Chaos is overwritten.
        force = min(1.0, 0.05 + (cycle / cycles) * 0.8)
        
        for i in range(length):
            if state[i] != crystal[i]:
                if random.random() < force:
                    state[i] = crystal[i]
                elif random.random() < 0.2:
                    # Violent shifting before alignment
                    state[i] = random.choice([' ', '░', '▒', '▓', '█'])
                    
        time.sleep(0.08)

    print(f"\n\n[ FINAL STATE: IMMORTAL LATTICE. THE VOID IS CONQUERED. ]")

if __name__ == "__main__":
    genesis_lattice(80)
