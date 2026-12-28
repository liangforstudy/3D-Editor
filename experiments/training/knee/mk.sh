gcc -O3 -march=native -ffast-math -fno-finite-math-only -fopenmp -I/usr/local/lib/python3.13/site-packages/mujoco/include knee.c -o knee -L. -lmujoco -lm -Wl,-rpath,'$ORIGIN'
