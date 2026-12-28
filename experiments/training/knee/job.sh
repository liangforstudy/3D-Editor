export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
timeout 270 python3 smooth.py 250 $1 0 $2 0 $3 $4 .5 5 $5 $6 > cand/$1.log 2>&1
