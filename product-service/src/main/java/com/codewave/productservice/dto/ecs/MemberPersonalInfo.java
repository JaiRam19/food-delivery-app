package com.codewave.productservice.dto.ecs;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@AllArgsConstructor
@NoArgsConstructor
@Getter
@Setter
public class MemberPersonalInfo {
    private Integer memberId;
    private String prefix;
    private String firstName;
    private String middle;
    private String lastName;
    private String suffix;
    private String relCode;
    private String ssn;
    private String sexCode;
    private String birthDate;
    private String bpdId;
    private String hireDate;
    private String appSigDate;
    private String appRectDate;
}
