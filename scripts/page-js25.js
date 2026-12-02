document.getElementById('tutor-registration-form').addEventListener('submit', function(e){

    e.preventDefault();



    let course = document.getElementById('selected_course').value;

    let phone  = document.getElementById('student_phone').value;

    let email  = document.querySelector('[name=email]').value;

    let name   = document.querySelector('[name=full_name]').value;



    // Course wise amount (₹ → paise)

    let prices = {

        DPT: 8500,

        BPT: 9750,

        CPT: 6500,

        MPT: 12500

    };



    if(!course){

        alert("Please select a course");

        return;

    }



    let amount = prices[course] * 100;



    var options = {

        key: "rzp_live_RIcWf7xKmmqO7R", // 🔴 apna Razorpay KEY ID

        amount: amount,

        currency: "INR",

        name: "BPMA",

        description: course + " Registration",

        prefill: {

            name: name,

            email: email,

            contact: phone

        },

        handler: function (response) {



            // password = phone

            document.getElementById('hidden_pass').value = phone;

            document.getElementById('hidden_pass_confirm').value = phone;



            // payment id

            let pid = document.createElement("input");

            pid.type = "hidden";

            pid.name = "razorpay_payment_id";

            pid.value = response.razorpay_payment_id;

            document.getElementById('tutor-registration-form').appendChild(pid);



            // FINAL submit (PHP + Tutor LMS run hoga)

            document.getElementById('tutor-registration-form').submit();

        }

    };



    new Razorpay(options).open();

});