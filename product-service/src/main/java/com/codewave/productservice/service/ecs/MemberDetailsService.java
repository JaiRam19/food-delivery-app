package com.codewave.productservice.service.ecs;

import com.codewave.productservice.client.EcsClient;
import com.codewave.productservice.dto.ecs.EcsMemberDetailsPayload;
import com.codewave.productservice.dto.ecs.MemberPersonalInfo;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class MemberDetailsService {
    private final EcsClient ecsClient;

    public MemberPersonalInfo getMemberPersonalInfo(EcsMemberDetailsPayload request)
    {
        return ecsClient.callEcsServiceForPersonalInfo(request);
    }
}
