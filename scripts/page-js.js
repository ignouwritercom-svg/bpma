function showError(msg){

    alert(msg); // simple & safe (chaaho to UI error bana denge)

}



/* ============================

   STEP CONTROLLER WITH VALIDATION

============================ */

function goStep(step){



    /* ---------- STEP 1 VALIDATION ---------- */

    if(step === 2){

        let requiredStep1 = document.querySelectorAll(

            '#step1 input[required], #step1 select[required]'

        );

        for(let field of requiredStep1){

            if(!field.value){

                showError('Please fill all required fields in Step 1');

                field.focus();

                return;

            }

        }

    }



    /* ---------- STEP 2 VALIDATION ---------- */

    if(step === 3){

        let requiredStep2 = document.querySelectorAll(

            '#step2 input[required]'

        );

        for(let field of requiredStep2){

            if(!field.value){

                showError('Please upload all required documents in Step 2');

                field.focus();

                return;

            }

        }

    }



    document.querySelectorAll('.step').forEach(s=>s.classList.remove('active'));

    document.getElementById('step'+step).classList.add('active');

    window.scrollTo({top:0,behavior:'smooth'});

}



/* ============================

   COURSE SELECTION

============================ */

function selectCourse(course,url){

    document.getElementById('selected_course').value = course;

    document.getElementById('payment_url').value = url;

    document.getElementById('payBtn').disabled = false;

}



/* ============================

   PAYMENT REDIRECT (STEP 3)

============================ */